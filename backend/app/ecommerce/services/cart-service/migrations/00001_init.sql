-- +goose Up
CREATE TABLE carts (
    id          BIGINT PRIMARY KEY,
    name        TEXT        NOT NULL,
    customer_id TEXT        NOT NULL,
    status      TEXT        NOT NULL DEFAULT 'ACTIVE' CONSTRAINT carts_status_chk CHECK (status IN ('ACTIVE', 'INACTIVE')),
    is_default  BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX carts_customer_idx ON carts (customer_id);

CREATE UNIQUE INDEX carts_one_default_per_customer ON carts (customer_id) WHERE is_default AND status = 'ACTIVE';

CREATE TABLE cart_items (
    id         BIGINT PRIMARY KEY,
    cart_id    BIGINT      NOT NULL REFERENCES carts (id) ON DELETE CASCADE,
    product_id TEXT        NOT NULL,
    quantity   INTEGER     NOT NULL CHECK (quantity > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT cart_items_cart_product_uq UNIQUE (cart_id, product_id)
);

CREATE TABLE pending_order_clears (
    order_id    TEXT PRIMARY KEY,
    customer_id TEXT        NOT NULL,
    product_ids TEXT[]      NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX pending_order_clears_created_at ON pending_order_clears (created_at);

CREATE TABLE outbox (
    id            UUID PRIMARY KEY,
    aggregatetype TEXT        NOT NULL,
    aggregateid   TEXT        NOT NULL,
    type          TEXT        NOT NULL,
    payload       BYTEA       NOT NULL,
    traceparent   TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE processed_events (
    event_id     TEXT        NOT NULL,
    consumer     TEXT        NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (event_id, consumer)
);

-- +goose Down
DROP TABLE processed_events;
DROP TABLE outbox;
DROP TABLE pending_order_clears;
DROP TABLE cart_items;
DROP TABLE carts;
