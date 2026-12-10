package domain

import "testing"

func TestQueryNormalize(t *testing.T) {
	q, err := Query{Text: "  áo  "}.Normalize()
	if err != nil || q.Text != "áo" || q.Size != 20 || q.Sort != SortRelevance {
		t.Fatalf("%+v %v", q, err)
	}
	if q, _ := (Query{Size: 1000}).Normalize(); q.Size != MaxSize {
		t.Fatalf("size cap: %d", q.Size)
	}
	for _, bad := range []Query{{Sort: "foo"}, {MinPrice: 10, MaxPrice: 5, Currency: "USD"}, {Page: 500, Size: 100},
		{MinPrice: 10}, {Attributes: map[string][]string{"ram": {}}}} {
		if _, err := bad.Normalize(); err == nil {
			t.Fatalf("%+v must fail", bad)
		}
	}
}

func TestSearchable(t *testing.T) {
	if !(Product{Status: "active"}).Searchable() || (Product{Status: "INACTIVE"}).Searchable() {
		t.Fatal("status mapping")
	}
}

func TestDiscountPercent(t *testing.T) {
	cases := []struct {
		price, compareAt int64
		want             int
	}{
		{1500, 2000, 25},
		{1999, 3000, 33},
		{2000, 2000, 0},
		{2500, 2000, 0},
		{1000, 0, 0},
	}
	for _, c := range cases {
		if got := DiscountPercent(c.price, c.compareAt); got != c.want {
			t.Errorf("DiscountPercent(%d, %d): got %d, want %d", c.price, c.compareAt, got, c.want)
		}
	}
}
