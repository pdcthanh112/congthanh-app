import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, from, map, switchMap } from 'rxjs';
import { AdminGraphqlService } from '../core/admin-graphql.service';
import { APP_CONFIG } from '../core/config';
import {
  AdjustmentKind,
  ProductDetail,
  ProductDraft,
  ProductImage,
  ProductListPage,
  ProductStatus,
  ProductVariant,
  StockLevel,
  VariantDraft,
  VariantOption,
  toVariantRequest,
} from './products.models';

interface Envelope<T> {
  data: T;
}

/** Vé upload của media-service: PUT file thẳng lên object storage bằng URL ký sẵn kèm header bắt buộc. */
interface UploadTicket {
  media: { id: string };
  uploadUrl: string;
  headers: Record<string, string> | null;
}

interface Media {
  id: string;
  url: string;
}

const LIST = `query AdminProducts($categoryId: ID, $page: Int!, $limit: Int!) {
  adminProducts(categoryId: $categoryId, page: $page, limit: $limit) {
    page totalPages totalItems
    items {
      id name sku slug status active thumbnail brandName sellerId
      price { amount currency formatted }
      categories { id name }
      stock { productId available reserved total reorderPoint needsReorder status }
    }
  } }`;
const PRODUCT_TAGS = `query ProductTags($id: ID!) { adminProduct(id: $id) { id tags { id } } }`;
const SET_TAGS = `mutation SetProductTags($productId: ID!, $tagIds: [Int!]!) { setProductTags(productId: $productId, tagIds: $tagIds) { id } }`;
const ADJUST = `mutation AdjustInventory($input: AdjustInventoryInput!) {
  adjustInventory(input: $input) { newQuantity stock { productId available reserved total reorderPoint needsReorder status } } }`;

/** Sản phẩm: đọc danh sách qua supergraph backoffice, ghi qua REST product-service; tồn kho qua inventory-service. */
@Injectable({ providedIn: 'root' })
export class ProductsApiService {
  private readonly http = inject(HttpClient);
  private readonly gql = inject(AdminGraphqlService);
  private readonly base = `${APP_CONFIG.apiBase}/products`;

  list(categoryId: string | null, page: number, limit: number): Observable<ProductListPage> {
    return this.gql
      .request<{ adminProducts: ProductListPage }>(LIST, { categoryId, page, limit })
      .pipe(map((r) => r.adminProducts));
  }

  detail(id: string): Observable<ProductDetail> {
    return this.http.get<Envelope<ProductDetail>>(`${this.base}/${encodeURIComponent(id)}/detail`).pipe(map((r) => r.data));
  }

  /** Tạo mới (version null) hoặc sửa; giá gửi dạng chuỗi để backend đọc thẳng thành BigDecimal. */
  save(draft: ProductDraft): Observable<ProductDetail> {
    const body = {
      name: draft.name.trim(),
      slug: draft.slug.trim() || null,
      sku: draft.sku.trim() || null,
      gtin: draft.gtin.trim() || null,
      price: draft.price.trim() || null,
      currency: draft.currency.trim().toUpperCase() || null,
      description: draft.description,
      supplier: draft.supplier.trim() || null,
      brandId: draft.brandId,
      featured: draft.featured,
      categoryIds: draft.categoryIds,
    };
    const request =
      draft.id === null
        ? this.http.post<Envelope<ProductDetail>>(this.base, { ...body, status: draft.status })
        : this.http.put<Envelope<ProductDetail>>(this.base, { ...body, id: draft.id, version: draft.version });
    return request.pipe(map((r) => r.data));
  }

  changeStatus(id: string, status: ProductStatus): Observable<ProductDetail> {
    return this.http
      .patch<Envelope<ProductDetail>>(`${this.base}/${encodeURIComponent(id)}/status`, { status })
      .pipe(map((r) => r.data));
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/delete/${encodeURIComponent(id)}`);
  }

  tagIds(productId: string): Observable<number[]> {
    return this.gql
      .request<{ adminProduct: { tags: { id: number }[] } | null }>(PRODUCT_TAGS, { id: productId })
      .pipe(map((r) => r.adminProduct?.tags.map((t) => t.id) ?? []));
  }

  setTags(productId: string, tagIds: number[]): Observable<unknown> {
    return this.gql.request(SET_TAGS, { productId, tagIds });
  }

  /**
   * Upload một ảnh rồi gắn vào sản phẩm: xin URL ký sẵn (media-service), PUT file lên object storage bằng `fetch` (không
   * gắn Bearer token vì đó là host khác), báo hoàn tất để lấy URL công khai, rồi tạo ProductImage với id = media id.
   */
  uploadImage(productId: string, file: File, displayOrder: number, isDefault: boolean): Observable<ProductImage> {
    const media = `${APP_CONFIG.apiBase}/media`;
    return this.http
      .post<Envelope<UploadTicket>>(`${media}/uploads`, {
        purpose: 'PRODUCT_IMAGE',
        fileName: file.name,
        contentType: file.type,
        sizeBytes: file.size,
      })
      .pipe(
        switchMap((r) => from(putObject(r.data, file)).pipe(map(() => r.data.media.id))),
        switchMap((id) => this.http.post<Envelope<Media>>(`${media}/${encodeURIComponent(id)}/complete`, {})),
        switchMap((r) =>
          this.http.post<Envelope<ProductImage>>(`${APP_CONFIG.apiBase}/product-image/create`, {
            id: r.data.id,
            product: productId,
            imagePath: r.data.url,
            displayOrder,
            isDefault,
          })
        ),
        map((r) => r.data)
      );
  }

  removeImage(productId: string, imageId: string): Observable<void> {
    return this.http.delete<void>(
      `${APP_CONFIG.apiBase}/product-image/${encodeURIComponent(productId)}/${encodeURIComponent(imageId)}`
    );
  }

  /** Biến thể đang bán của sản phẩm cha (product-service chỉ trả biến thể ACTIVE). */
  variants(parentId: string): Observable<ProductVariant[]> {
    return this.http.get<ProductVariant[]>(`${this.base}/backoffice/product-variations/${encodeURIComponent(parentId)}`);
  }

  variantOptions(): Observable<VariantOption[]> {
    return this.http.get<Envelope<VariantOption[]>>(`${APP_CONFIG.apiBase}/variant-options`).pipe(map((r) => r.data));
  }

  createVariantOption(name: string): Observable<VariantOption> {
    return this.http
      .post<Envelope<VariantOption>>(`${APP_CONFIG.apiBase}/variant-options`, { name: name.trim() })
      .pipe(map((r) => r.data));
  }

  createVariant(parentId: string, draft: VariantDraft): Observable<ProductVariant> {
    return this.http
      .post<Envelope<ProductVariant>>(`${APP_CONFIG.apiBase}/products/${encodeURIComponent(parentId)}/variants`, toVariantRequest(draft))
      .pipe(map((r) => r.data));
  }

  adjustInventory(productId: string, change: number, kind: AdjustmentKind, reason: string): Observable<StockLevel | null> {
    return this.gql
      .request<{ adjustInventory: { stock: StockLevel | null } }>(ADJUST, { input: { productId, change, kind, reason } })
      .pipe(map((r) => r.adjustInventory.stock));
  }
}

/** PUT file lên URL ký sẵn; lỗi HTTP đổi thành Error để observer chung báo lỗi. */
async function putObject(ticket: UploadTicket, file: File): Promise<void> {
  const res = await fetch(ticket.uploadUrl, { method: 'PUT', headers: { ...(ticket.headers ?? {}), 'Content-Type': file.type }, body: file });
  if (!res.ok) throw new Error(`upload failed with status ${res.status}`);
}
