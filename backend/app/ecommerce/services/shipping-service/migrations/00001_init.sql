-- +goose Up
CREATE TABLE shipping_rates (
    id               BIGSERIAL PRIMARY KEY,
    carrier          TEXT    NOT NULL,
    service_code     TEXT    NOT NULL,
    service_name     TEXT    NOT NULL,
    country_code     CHAR(2) NOT NULL,
    region_code      TEXT    NOT NULL DEFAULT '',
    currency         CHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    base_fee_minor   BIGINT  NOT NULL CHECK (base_fee_minor >= 0),      -- gồm kg đầu tiên
    per_kg_fee_minor BIGINT  NOT NULL CHECK (per_kg_fee_minor >= 0),    -- mỗi kg tiếp theo (làm tròn lên)
    free_over_minor  BIGINT CHECK (free_over_minor IS NULL OR free_over_minor >= 0), -- miễn phí khi giá trị đơn >= mức này
    days_min         INT     NOT NULL CHECK (days_min >= 0),
    days_max         INT     NOT NULL,
    active           BOOLEAN NOT NULL DEFAULT true,
    UNIQUE (carrier, service_code, country_code, region_code),
    CONSTRAINT shipping_rates_days_chk CHECK (days_max >= days_min)
);

CREATE TABLE shipments (
    id              BIGINT PRIMARY KEY,
    order_id        TEXT        NOT NULL UNIQUE,
    customer_id     TEXT        NOT NULL,
    carrier         TEXT        NOT NULL DEFAULT '',
    service_code    TEXT        NOT NULL DEFAULT '',
    tracking_number TEXT UNIQUE,
    status          TEXT        NOT NULL CONSTRAINT shipments_status_chk
        CHECK (status IN ('PENDING', 'LABEL_CREATED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'RETURNED', 'CANCELLED')),
    address         JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX shipments_customer ON shipments (customer_id, created_at DESC);

CREATE TABLE shipment_events (
    id          BIGSERIAL PRIMARY KEY,
    shipment_id BIGINT      NOT NULL REFERENCES shipments (id) ON DELETE CASCADE,
    status      TEXT        NOT NULL CONSTRAINT shipment_events_status_chk
        CHECK (status IN ('PENDING', 'LABEL_CREATED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'RETURNED', 'CANCELLED')),
    note        TEXT        NOT NULL DEFAULT '',
    location    TEXT        NOT NULL DEFAULT '',
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX shipment_events_shipment ON shipment_events (shipment_id, occurred_at);

CREATE TABLE outbox (
    id            UUID PRIMARY KEY,
    aggregatetype TEXT        NOT NULL,
    aggregateid   TEXT        NOT NULL,
    type          TEXT        NOT NULL,
    payload       BYTEA       NOT NULL,
    traceparent   TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Khoá chính (event_id, consumer) giống Java/TS: hai consumer group cùng ghi một bảng không chặn nhau.
CREATE TABLE processed_events (
    event_id     TEXT        NOT NULL,
    consumer     TEXT        NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (event_id, consumer)
);

-- ADR 0015: thị trường chính là Mỹ. Giá tính bằng cent; kho chính ở New Jersey nên bờ Đông nhanh hơn.
-- Standard miễn phí cho đơn từ $50.
INSERT INTO shipping_rates (carrier, service_code, service_name, country_code, region_code, currency, base_fee_minor, per_kg_fee_minor, free_over_minor, days_min, days_max) VALUES
  ('internal', 'standard', 'Standard Shipping', 'US', '',   'USD', 599,  150, 5000, 3, 5),
  ('internal', 'standard', 'Standard Shipping', 'US', 'NJ', 'USD', 499,  100, 5000, 1, 3),
  ('internal', 'standard', 'Standard Shipping', 'US', 'NY', 'USD', 499,  100, 5000, 1, 3),
  ('internal', 'standard', 'Standard Shipping', 'US', 'AK', 'USD', 1499, 400, NULL, 5, 9),
  ('internal', 'standard', 'Standard Shipping', 'US', 'HI', 'USD', 1499, 400, NULL, 5, 9),
  ('internal', 'express',  'Express Shipping',  'US', '',   'USD', 1499, 250, NULL, 1, 2);

-- +goose Down
DROP TABLE processed_events;
DROP TABLE outbox;
DROP TABLE shipment_events;
DROP TABLE shipments;
DROP TABLE shipping_rates;
