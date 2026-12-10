package app

import (
	"context"
	"testing"
	"time"
)

// listingStore chỉ hiện thực Active; các method khác của FlashSaleStore không được gọi trong test này.
type listingStore struct {
	FlashSaleStore
	sales []FlashSaleListing
}

func (s listingStore) Active(context.Context) ([]FlashSaleListing, error) { return s.sales, nil }

type noClaims struct{}

func (noClaims) PublishClaim(context.Context, PublishedClaim) error { return nil }

func TestActiveFlashSalesDropsEndedAndSortsByOpening(t *testing.T) {
	now := time.Date(2026, 12, 9, 12, 0, 0, 0, time.UTC)
	past, future := now.Add(-time.Minute), now.Add(time.Hour)
	store := listingStore{sales: []FlashSaleListing{
		{SaleID: "late", OpensAt: now.Add(30 * time.Minute), EndsAt: &future},
		{SaleID: "ended", OpensAt: now.Add(-time.Hour), EndsAt: &past},
		{SaleID: "open", OpensAt: now.Add(-10 * time.Minute)},
	}}
	s := NewService(nil, nil, nil, store, noClaims{}, Options{})
	s.now = func() time.Time { return now }

	got, err := s.ActiveFlashSales(context.Background())

	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 2 || got[0].SaleID != "open" || got[1].SaleID != "late" {
		t.Fatalf("got %+v, want [open late]", got)
	}
}

func TestActiveFlashSalesEmptyWhenFlashSaleDisabled(t *testing.T) {
	s := NewService(nil, nil, nil, nil, nil, Options{})

	got, err := s.ActiveFlashSales(context.Background())

	if err != nil || got == nil || len(got) != 0 {
		t.Fatalf("got %v %v, want empty list", got, err)
	}
}
