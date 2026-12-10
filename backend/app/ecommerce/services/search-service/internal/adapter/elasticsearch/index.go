// Package elasticsearch là driven adapter Index qua REST API của Elasticsearch 9 (net/http, không cần SDK).
package elasticsearch

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"time"

	"go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp"

	"github.com/pdcthanh112/CongThanhApp/backend/app/ecommerce/libs/go/platform/apperr"
	"github.com/pdcthanh112/CongThanhApp/backend/app/ecommerce/services/search-service/internal/domain"
)

type Config struct {
	URL      string
	Index    string
	Username string
	Password string
	// APIKey (dạng base64 "id:key" như Kibana/Elastic Cloud trả về) được ưu tiên hơn Username/Password.
	APIKey string
}

type Index struct {
	cfg  Config
	http *http.Client
}

func New(cfg Config) *Index {
	return &Index{cfg: cfg, http: &http.Client{Timeout: 5 * time.Second, Transport: otelhttp.NewTransport(http.DefaultTransport)}}
}

// Mapping: tên sản phẩm phân tích có bỏ dấu (asciifolding) để "cafe" khớp "Café";
// name.ac dùng edge n-gram cho gợi ý khi đang gõ. attributes/options là nested để bộ lọc "code=ram, value=8 GB"
// khớp trên cùng một phần tử (ADR 0030). discountPercent thêm ở products-v3. Mapping strict: đổi mapping thì tạo chỉ mục mới (đổi ELASTICSEARCH_INDEX)
// rồi dựng lại từ product-service.
var mapping = map[string]any{
	"settings": map[string]any{
		"analysis": map[string]any{
			"filter": map[string]any{
				"edge_2_20": map[string]any{"type": "edge_ngram", "min_gram": 2, "max_gram": 20},
			},
			"analyzer": map[string]any{
				"folded":       map[string]any{"tokenizer": "standard", "filter": []string{"lowercase", "asciifolding"}},
				"autocomplete": map[string]any{"tokenizer": "standard", "filter": []string{"lowercase", "asciifolding", "edge_2_20"}},
			},
		},
	},
	"mappings": map[string]any{
		"dynamic": "strict",
		"properties": map[string]any{
			"id":   map[string]any{"type": "keyword"},
			"sku":  map[string]any{"type": "keyword"},
			"slug": map[string]any{"type": "keyword"},
			"name": map[string]any{
				"type": "text", "analyzer": "folded",
				"fields": map[string]any{
					"ac":  map[string]any{"type": "text", "analyzer": "autocomplete", "search_analyzer": "folded"},
					"raw": map[string]any{"type": "keyword", "ignore_above": 256},
				},
			},
			"skus":        map[string]any{"type": "keyword"},
			"categoryId":  map[string]any{"type": "keyword"},
			"categoryIds": map[string]any{"type": "keyword"},
			"brandId":     map[string]any{"type": "keyword"},
			// scaling_factor 10000: đủ cho đơn vị tiền 3 chữ số lẻ (BHD, KWD).
			"price":           map[string]any{"type": "scaled_float", "scaling_factor": 10000},
			"priceMax":        map[string]any{"type": "scaled_float", "scaling_factor": 10000},
			"currency":        map[string]any{"type": "keyword"},
			"status":          map[string]any{"type": "keyword"},
			"featured":        map[string]any{"type": "boolean"},
			"discountPercent": map[string]any{"type": "integer"},
			"searchText":      map[string]any{"type": "text", "analyzer": "folded"},
			"attributes": map[string]any{"type": "nested", "properties": map[string]any{
				"code":   map[string]any{"type": "keyword"},
				"name":   map[string]any{"type": "keyword", "index": false},
				"value":  map[string]any{"type": "keyword"},
				"number": map[string]any{"type": "double"},
			}},
			"options": map[string]any{"type": "nested", "properties": map[string]any{
				"name":  map[string]any{"type": "keyword"},
				"value": map[string]any{"type": "keyword"},
			}},
			"updatedAt": map[string]any{"type": "date"},
		},
	},
}

// EnsureIndex tạo chỉ mục (kèm mapping) nếu chưa có.
func (x *Index) EnsureIndex(ctx context.Context) error {
	code, _, err := x.do(ctx, http.MethodHead, "/"+x.cfg.Index, nil)
	if err != nil || code == http.StatusOK {
		return err
	}
	code, body, err := x.do(ctx, http.MethodPut, "/"+x.cfg.Index, mapping)
	if err != nil {
		return err
	}
	if code >= 300 && !strings.Contains(string(body), "resource_already_exists_exception") {
		return fmt.Errorf("create index %s: %d %s", x.cfg.Index, code, body)
	}
	return nil
}

func (x *Index) Ping(ctx context.Context) error {
	code, _, err := x.do(ctx, http.MethodGet, "/_cluster/health?timeout=2s", nil)
	if err == nil && code >= 300 {
		err = fmt.Errorf("elasticsearch health: %d", code)
	}
	return err
}

func versionQS(v int64) string {
	return "?version=" + strconv.FormatInt(v, 10) + "&version_type=external_gte"
}

// Upsert ghi tài liệu với version ngoài: event cũ hơn bản đang có (409) bị bỏ qua. % giảm đến từ pricing-service nên
// giữ lại giá trị đang có trong chỉ mục; nếu PriceChanged đến xen giữa lần đọc và lần ghi thì % giảm cũ có thể bị ghi
// đè cho tới lần đổi giá sau (chấp nhận được với việc sắp xếp).
func (x *Index) Upsert(ctx context.Context, p domain.Product, version int64) error {
	discount, err := x.currentDiscount(ctx, p.ID)
	if err != nil {
		return err
	}
	p.DiscountPercent = discount
	code, body, err := x.do(ctx, http.MethodPut, "/"+x.cfg.Index+"/_doc/"+url.PathEscape(p.ID)+versionQS(version), p)
	if err != nil {
		return err
	}
	if code >= 300 && code != http.StatusConflict {
		return fmt.Errorf("index product %s: %d %s", p.ID, code, body)
	}
	return nil
}

// SetDiscount cập nhật một phần tài liệu; 404 (sản phẩm chưa lập chỉ mục) bị bỏ qua.
func (x *Index) SetDiscount(ctx context.Context, productID string, percent int) error {
	body := map[string]any{"doc": map[string]any{"discountPercent": percent}}
	code, resp, err := x.do(ctx, http.MethodPost, "/"+x.cfg.Index+"/_update/"+url.PathEscape(productID)+"?retry_on_conflict=3", body)
	if err != nil {
		return err
	}
	if code >= 300 && code != http.StatusNotFound {
		return fmt.Errorf("update discount %s: %d %s", productID, code, resp)
	}
	return nil
}

func (x *Index) currentDiscount(ctx context.Context, id string) (int, error) {
	code, body, err := x.do(ctx, http.MethodGet, "/"+x.cfg.Index+"/_doc/"+url.PathEscape(id)+"?_source_includes=discountPercent", nil)
	if err != nil {
		return 0, err
	}
	if code == http.StatusNotFound {
		return 0, nil
	}
	if code >= 300 {
		return 0, fmt.Errorf("get product %s: %d %s", id, code, body)
	}
	var doc struct {
		Source struct {
			DiscountPercent int `json:"discountPercent"`
		} `json:"_source"`
	}
	if err := json.Unmarshal(body, &doc); err != nil {
		return 0, fmt.Errorf("decode product %s: %w", id, err)
	}
	return doc.Source.DiscountPercent, nil
}

func (x *Index) Delete(ctx context.Context, id string, version int64) error {
	code, body, err := x.do(ctx, http.MethodDelete, "/"+x.cfg.Index+"/_doc/"+url.PathEscape(id)+versionQS(version), nil)
	if err != nil {
		return err
	}
	if code >= 300 && code != http.StatusNotFound && code != http.StatusConflict {
		return fmt.Errorf("delete product %s: %d %s", id, code, body)
	}
	return nil
}

// BuildSearch dựng truy vấn Elasticsearch. Lọc danh mục nằm ở post_filter để facet danh mục vẫn đếm
// trên toàn bộ kết quả của từ khoá (người dùng thấy các danh mục khác còn bao nhiêu sản phẩm). Các bộ lọc khác
// (thương hiệu, thuộc tính, option, giá) thu hẹp cả kết quả lẫn facet.
func BuildSearch(q domain.Query) map[string]any {
	var must any = map[string]any{"match_all": map[string]any{}}
	if q.Text != "" {
		must = map[string]any{"multi_match": map[string]any{
			"query": q.Text, "fields": []string{"name^3", "name.ac", "sku^5", "skus^5", "searchText"},
			"type": "best_fields", "operator": "and", "fuzziness": "AUTO",
		}}
	}
	filters := []any{}
	if q.Currency != "" {
		filters = append(filters, map[string]any{"term": map[string]any{"currency": q.Currency}})
	}
	if q.MinPrice > 0 || q.MaxPrice > 0 {
		// Sản phẩm có variant khớp khi khoảng giá [price, priceMax] giao với khoảng lọc.
		if q.MinPrice > 0 {
			filters = append(filters, map[string]any{"range": map[string]any{"priceMax": map[string]any{"gte": q.MinPrice}}})
		}
		if q.MaxPrice > 0 {
			filters = append(filters, map[string]any{"range": map[string]any{"price": map[string]any{"lte": q.MaxPrice}}})
		}
	}
	if q.OnSale {
		filters = append(filters, map[string]any{"range": map[string]any{"discountPercent": map[string]any{"gt": 0}}})
	}
	if len(q.BrandIDs) > 0 {
		filters = append(filters, map[string]any{"terms": map[string]any{"brandId": q.BrandIDs}})
	}
	for _, k := range sortedKeys(q.Attributes) {
		filters = append(filters, nestedTerms("attributes", "code", k, q.Attributes[k]))
	}
	for _, k := range sortedKeys(q.Options) {
		filters = append(filters, nestedTerms("options", "name", k, q.Options[k]))
	}
	body := map[string]any{
		"query":            map[string]any{"bool": map[string]any{"must": must, "filter": filters}},
		"from":             q.Page * q.Size,
		"size":             q.Size,
		"track_total_hits": true,
		"aggs": map[string]any{
			"categories": map[string]any{"terms": map[string]any{"field": "categoryIds", "size": 30}},
			"brands":     map[string]any{"terms": map[string]any{"field": "brandId", "size": 30}},
			"attributes": nestedFacet("attributes", "code"),
			"options":    nestedFacet("options", "name"),
		},
	}
	if q.CategoryID != "" {
		body["post_filter"] = map[string]any{"term": map[string]any{"categoryIds": q.CategoryID}}
	}
	switch q.Sort {
	case domain.SortPriceAsc:
		body["sort"] = []any{map[string]any{"price": "asc"}, "_score"}
	case domain.SortPriceDesc:
		body["sort"] = []any{map[string]any{"priceMax": "desc"}, "_score"}
	case domain.SortNewest:
		body["sort"] = []any{map[string]any{"updatedAt": "desc"}, "_score"}
	case domain.SortDiscount:
		body["sort"] = []any{map[string]any{"discountPercent": map[string]any{"order": "desc", "missing": "_last"}}, "_score"}
	}
	return body
}

// nestedTerms: một phần tử của mảng nested có key = k và value thuộc vs (OR các giá trị).
func nestedTerms(path, keyField, k string, vs []string) map[string]any {
	return map[string]any{"nested": map[string]any{
		"path": path,
		"query": map[string]any{"bool": map[string]any{"filter": []any{
			map[string]any{"term": map[string]any{path + "." + keyField: k}},
			map[string]any{"terms": map[string]any{path + ".value": vs}},
		}}},
	}}
}

func nestedFacet(path, keyField string) map[string]any {
	return map[string]any{
		"nested": map[string]any{"path": path},
		"aggs": map[string]any{"keys": map[string]any{
			"terms": map[string]any{"field": path + "." + keyField, "size": 30},
			"aggs":  map[string]any{"values": map[string]any{"terms": map[string]any{"field": path + ".value", "size": 50}}},
		}},
	}
}

func sortedKeys(m map[string][]string) []string {
	keys := make([]string, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	return keys
}

type bucket struct {
	Key      string `json:"key"`
	DocCount int64  `json:"doc_count"`
}

type nestedAgg struct {
	Keys struct {
		Buckets []struct {
			bucket
			Values struct {
				Buckets []bucket `json:"buckets"`
			} `json:"values"`
		} `json:"buckets"`
	} `json:"keys"`
}

func (n nestedAgg) groups() []domain.FacetGroup {
	out := []domain.FacetGroup{}
	for _, k := range n.Keys.Buckets {
		g := domain.FacetGroup{Key: k.Key, Values: make([]domain.Bucket, 0, len(k.Values.Buckets))}
		for _, v := range k.Values.Buckets {
			g.Values = append(g.Values, domain.Bucket{Value: v.Key, Count: v.DocCount})
		}
		out = append(out, g)
	}
	return out
}

type searchResp struct {
	Hits struct {
		Total struct {
			Value int64 `json:"value"`
		} `json:"total"`
		Hits []struct {
			Score  *float64       `json:"_score"`
			Source domain.Product `json:"_source"`
		} `json:"hits"`
	} `json:"hits"`
	Aggregations struct {
		Categories struct {
			Buckets []bucket `json:"buckets"`
		} `json:"categories"`
		Brands struct {
			Buckets []bucket `json:"buckets"`
		} `json:"brands"`
		Attributes nestedAgg `json:"attributes"`
		Options    nestedAgg `json:"options"`
	} `json:"aggregations"`
}

func (x *Index) Search(ctx context.Context, q domain.Query) (domain.Result, error) {
	code, body, err := x.do(ctx, http.MethodPost, "/"+x.cfg.Index+"/_search", BuildSearch(q))
	if err != nil {
		return domain.Result{}, apperr.Unavailable("search engine unavailable")
	}
	if code >= 300 {
		return domain.Result{}, fmt.Errorf("search: %d %s", code, body)
	}
	var r searchResp
	if err := json.Unmarshal(body, &r); err != nil {
		return domain.Result{}, err
	}
	out := domain.Result{Total: r.Hits.Total.Value, Hits: make([]domain.Hit, 0, len(r.Hits.Hits)), Categories: []domain.Facet{}}
	for _, h := range r.Hits.Hits {
		hit := domain.Hit{Product: h.Source}
		if h.Score != nil {
			hit.Score = *h.Score
		}
		out.Hits = append(out.Hits, hit)
	}
	for _, b := range r.Aggregations.Categories.Buckets {
		out.Categories = append(out.Categories, domain.Facet{CategoryID: b.Key, Count: b.DocCount})
	}
	out.Brands = []domain.Bucket{}
	for _, b := range r.Aggregations.Brands.Buckets {
		out.Brands = append(out.Brands, domain.Bucket{Value: b.Key, Count: b.DocCount})
	}
	out.Attributes = r.Aggregations.Attributes.groups()
	out.Options = r.Aggregations.Options.groups()
	return out, nil
}

// Suggest: tên sản phẩm khớp tiền tố (bỏ dấu), gộp tên trùng.
func (x *Index) Suggest(ctx context.Context, prefix string, limit int) ([]string, error) {
	req := map[string]any{
		"size":     limit,
		"_source":  []string{"name"},
		"query":    map[string]any{"match": map[string]any{"name.ac": map[string]any{"query": prefix, "operator": "and"}}},
		"collapse": map[string]any{"field": "name.raw"},
	}
	code, body, err := x.do(ctx, http.MethodPost, "/"+x.cfg.Index+"/_search", req)
	if err != nil {
		return nil, apperr.Unavailable("search engine unavailable")
	}
	if code >= 300 {
		return nil, fmt.Errorf("suggest: %d %s", code, body)
	}
	var r searchResp
	if err := json.Unmarshal(body, &r); err != nil {
		return nil, err
	}
	out := make([]string, 0, len(r.Hits.Hits))
	for _, h := range r.Hits.Hits {
		out = append(out, h.Source.Name)
	}
	return out, nil
}

func (x *Index) do(ctx context.Context, method, path string, body any) (int, []byte, error) {
	var rd io.Reader
	if body != nil {
		b, err := json.Marshal(body)
		if err != nil {
			return 0, nil, err
		}
		rd = bytes.NewReader(b)
	}
	req, err := http.NewRequestWithContext(ctx, method, strings.TrimRight(x.cfg.URL, "/")+path, rd)
	if err != nil {
		return 0, nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	switch {
	case x.cfg.APIKey != "":
		req.Header.Set("Authorization", "ApiKey "+x.cfg.APIKey)
	case x.cfg.Username != "":
		req.SetBasicAuth(x.cfg.Username, x.cfg.Password)
	}
	res, err := x.http.Do(req)
	if err != nil {
		return 0, nil, err
	}
	defer res.Body.Close()
	b, err := io.ReadAll(io.LimitReader(res.Body, 8<<20))
	return res.StatusCode, b, err
}
