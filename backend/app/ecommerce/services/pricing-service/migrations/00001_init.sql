-- +goose Up
CREATE TABLE price_lists (
    id             BIGSERIAL PRIMARY KEY,
    code           TEXT        NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9][a-z0-9_-]{0,62}$'),
    name           TEXT        NOT NULL,
    currency       CHAR(3)     NOT NULL,
    customer_group TEXT        NOT NULL DEFAULT '',
    priority       INT         NOT NULL DEFAULT 0,
    active         BOOLEAN     NOT NULL DEFAULT TRUE,
    starts_at      TIMESTAMPTZ,
    ends_at        TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

CREATE TABLE prices (
    price_list_id    BIGINT      NOT NULL REFERENCES price_lists (id) ON DELETE CASCADE,
    product_id       TEXT        NOT NULL,
    amount_minor     BIGINT      NOT NULL CHECK (amount_minor >= 0),
    compare_at_minor BIGINT      CHECK (compare_at_minor IS NULL OR compare_at_minor >= amount_minor),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by       TEXT        NOT NULL DEFAULT '',
    PRIMARY KEY (price_list_id, product_id)
);
CREATE INDEX prices_product ON prices (product_id);

CREATE TABLE price_schedules (
    id            BIGINT PRIMARY KEY,
    price_list_id BIGINT      NOT NULL REFERENCES price_lists (id) ON DELETE CASCADE,
    product_id    TEXT        NOT NULL,
    kind          TEXT        NOT NULL CHECK (kind IN ('SALE', 'FLASH')),
    amount_minor  BIGINT      NOT NULL CHECK (amount_minor >= 0),
    starts_at     TIMESTAMPTZ NOT NULL,
    ends_at       TIMESTAMPTZ,
    status        TEXT        NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'ACTIVE', 'ENDED', 'CANCELLED')),
    reason        TEXT        NOT NULL DEFAULT '',
    created_by    TEXT        NOT NULL DEFAULT '',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (ends_at IS NULL OR ends_at > starts_at)
);
CREATE INDEX price_schedules_product ON price_schedules (product_id, starts_at) WHERE status <> 'CANCELLED';
CREATE INDEX price_schedules_due ON price_schedules (status, starts_at, ends_at) WHERE status IN ('SCHEDULED', 'ACTIVE');

CREATE TABLE price_history (
    id            BIGSERIAL PRIMARY KEY,
    price_list_id BIGINT      NOT NULL REFERENCES price_lists (id) ON DELETE CASCADE,
    product_id    TEXT        NOT NULL,
    old_minor     BIGINT,
    new_minor     BIGINT      NOT NULL,
    reason        TEXT        NOT NULL,
    changed_by    TEXT        NOT NULL DEFAULT '',
    changed_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX price_history_product ON price_history (product_id, changed_at DESC);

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

-- ADR 0015: thị trường chính là Mỹ, bảng giá mặc định tính bằng USD (đơn vị nhỏ nhất: cent).
INSERT INTO price_lists (code, name, currency, priority) VALUES ('default', 'Retail', 'USD', 0);

-- +goose Down
DROP TABLE processed_events;
DROP TABLE outbox;
DROP TABLE price_history;
DROP TABLE price_schedules;
DROP TABLE prices;
DROP TABLE price_lists;
