CREATE INDEX orders_placed_at_idx ON orders (placed_at DESC, id DESC);

CREATE INDEX orders_status_placed_at_idx ON orders (status, placed_at DESC, id DESC);
