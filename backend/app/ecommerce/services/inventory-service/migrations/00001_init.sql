-- +goose Up
CREATE TABLE warehouses (
    id          TEXT PRIMARY KEY,
    name        TEXT        NOT NULL,
    location    TEXT        NOT NULL DEFAULT '',
    address     TEXT        NOT NULL DEFAULT '',
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO warehouses (id, name) VALUES ('WH-DEFAULT', 'Kho mặc định');

CREATE TABLE stocks (
    id               BIGINT PRIMARY KEY,
    product_id       TEXT        NOT NULL,
    sku              TEXT        NOT NULL DEFAULT '',
    warehouse_id     TEXT        NOT NULL REFERENCES warehouses (id),
    quantity         INTEGER     NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    reserved         INTEGER     NOT NULL DEFAULT 0 CHECK (reserved >= 0),
    in_transit       INTEGER     NOT NULL DEFAULT 0 CHECK (in_transit >= 0),
    reorder_point    INTEGER     NOT NULL DEFAULT 0 CHECK (reorder_point >= 0),
    reorder_quantity INTEGER     NOT NULL DEFAULT 0 CHECK (reorder_quantity >= 0),
    discontinued     BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT stocks_reserved_le_quantity CHECK (reserved <= quantity),
    CONSTRAINT stocks_product_warehouse_uq UNIQUE (product_id, warehouse_id)
);
CREATE INDEX stocks_sku_idx ON stocks (sku);

CREATE TABLE reservations (
    id          TEXT PRIMARY KEY,       
    customer_id TEXT        NOT NULL DEFAULT '',
    order_id    TEXT        NOT NULL DEFAULT '',
    type        TEXT        NOT NULL CONSTRAINT reservations_type_chk CHECK (type IN ('ORDER', 'CART', 'QUOTE', 'FLASH_SALE')),
    status      TEXT        NOT NULL CONSTRAINT reservations_status_chk CHECK (status IN ('RESERVED', 'RELEASED', 'EXPIRED', 'COMMITTED')),
    reason      TEXT        NOT NULL DEFAULT '',
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX reservations_expiry_idx ON reservations (expires_at) WHERE status = 'RESERVED';

CREATE TABLE reservation_items (
    reservation_id TEXT    NOT NULL REFERENCES reservations (id) ON DELETE CASCADE,
    stock_id       BIGINT  NOT NULL REFERENCES stocks (id),
    product_id     TEXT    NOT NULL,
    warehouse_id   TEXT    NOT NULL,
    quantity       INTEGER NOT NULL CHECK (quantity > 0),
    status         TEXT    NOT NULL DEFAULT 'RESERVED' CONSTRAINT reservation_items_status_chk
        CHECK (status IN ('RESERVED', 'RELEASED', 'EXPIRED', 'COMMITTED')),
    PRIMARY KEY (reservation_id, stock_id)
);

-- Lịch sử thay đổi tồn kho (thay cho InventoryHistory ở bản Java): nhật ký chỉ ghi thêm (mỗi lần giữ, nhả, trừ,
-- chỉnh), tăng theo lượng đơn và chỉ đọc theo (product_id, created_at). Partition RANGE theo tháng của created_at
-- (ADR 0032) để index nhỏ theo tháng, vacuum từng phần và sau này bỏ dữ liệu cũ bằng DETACH/DROP partition thay vì
-- DELETE hàng loạt. PK phải chứa cột partition nên là (id, created_at); id lấy từ sequence nên vẫn không trùng.
CREATE TABLE movements (
    id           BIGSERIAL,
    stock_id     BIGINT      NOT NULL REFERENCES stocks (id) ON DELETE CASCADE,
    product_id   TEXT        NOT NULL,
    warehouse_id TEXT        NOT NULL,
    kind         TEXT        NOT NULL,   -- RESERVE | RELEASE | COMMIT | ADJUST:<type> | SET
    change       INTEGER     NOT NULL,
    reference_id TEXT        NOT NULL DEFAULT '',
    reason       TEXT        NOT NULL DEFAULT '',
    actor        TEXT        NOT NULL DEFAULT '',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);
CREATE INDEX movements_product_idx ON movements (product_id, created_at DESC);
-- Lưới an toàn: job tạo partition ngừng chạy thì hàng vẫn ghi được; lần chạy sau chuyển chúng về partition tháng.
CREATE TABLE movements_default PARTITION OF movements DEFAULT;

-- +goose StatementBegin
-- Tạo partition tháng (UTC) cho bảng partition RANGE một cột thời gian, từ tháng cũ nhất còn nằm trong partition
-- DEFAULT (hoặc tháng hiện tại) tới months_ahead tháng sau. Hàng đã rơi vào DEFAULT thuộc khoảng của partition mới
-- được chuyển sang trước khi ATTACH. Idempotent, an toàn khi nhiều replica gọi cùng lúc; trả số partition đã tạo.
CREATE FUNCTION ensure_monthly_partitions(parent regclass, months_ahead int) RETURNS int
    LANGUAGE plpgsql
    SET search_path FROM CURRENT
AS $$
DECLARE
    nsp          text;
    rel          text;
    key_column   text;
    default_part regclass;
    oldest       timestamptz;
    month_start  timestamp;
    last_month   timestamp := date_trunc('month', now() AT TIME ZONE 'UTC') + make_interval(months => months_ahead);
    lo           timestamptz;
    hi           timestamptz;
    child        text;
    created      int := 0;
BEGIN
    SELECT n.nspname, c.relname INTO STRICT nsp, rel
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE c.oid = parent;
    SELECT a.attname INTO key_column
      FROM pg_partitioned_table pt
      JOIN pg_attribute a ON a.attrelid = pt.partrelid AND a.attnum = pt.partattrs[0]
     WHERE pt.partrelid = parent AND pt.partstrat = 'r' AND pt.partnatts = 1;
    IF key_column IS NULL THEN
        RAISE EXCEPTION 'table %.% is not range-partitioned by a single column', nsp, rel;
    END IF;
    -- Hai replica cùng chạy thì một bên chờ, rồi thấy partition đã có và bỏ qua.
    PERFORM pg_advisory_xact_lock(hashtext(nsp || '.' || rel || ':partitions'));

    SELECT c.oid::regclass INTO default_part
      FROM pg_inherits i JOIN pg_class c ON c.oid = i.inhrelid
     WHERE i.inhparent = parent AND pg_get_expr(c.relpartbound, c.oid) = 'DEFAULT';
    month_start := date_trunc('month', now() AT TIME ZONE 'UTC');
    IF default_part IS NOT NULL THEN
        EXECUTE format('SELECT min(%I) FROM %s', key_column, default_part) INTO oldest;
        IF oldest IS NOT NULL THEN
            month_start := least(month_start, date_trunc('month', oldest AT TIME ZONE 'UTC'));
        END IF;
    END IF;

    WHILE month_start <= last_month LOOP
        lo := month_start AT TIME ZONE 'UTC';
        hi := (month_start + interval '1 month') AT TIME ZONE 'UTC';
        child := format('%s_p%s', rel, to_char(month_start, 'YYYYMM'));
        IF to_regclass(format('%I.%I', nsp, child)) IS NULL THEN
            -- Tạo bảng rời rồi ATTACH (khoá SHARE UPDATE EXCLUSIVE trên bảng cha) thay vì PARTITION OF (ACCESS
            -- EXCLUSIVE), để không chặn đọc/ghi; index, PK, FK của bảng cha được tạo cho partition khi ATTACH.
            EXECUTE format('CREATE TABLE %I.%I (LIKE %s INCLUDING DEFAULTS INCLUDING CONSTRAINTS)', nsp, child, parent);
            IF default_part IS NOT NULL THEN
                -- SELECT * hợp lệ ở đây: bảng mới tạo bằng LIKE bảng cha nên cùng cột, cùng thứ tự với DEFAULT.
                EXECUTE format('WITH moved AS (DELETE FROM %s WHERE %I >= $1 AND %I < $2 RETURNING *) '
                                   'INSERT INTO %I.%I SELECT * FROM moved',
                               default_part, key_column, key_column, nsp, child)
                    USING lo, hi;
            END IF;
            EXECUTE format('ALTER TABLE %s ATTACH PARTITION %I.%I FOR VALUES FROM (%L) TO (%L)',
                           parent, nsp, child, lo, hi);
            created := created + 1;
        END IF;
        month_start := month_start + interval '1 month';
    END LOOP;
    RETURN created;
END
$$;
-- +goose StatementEnd

-- +goose StatementBegin
-- Janitor của service (libs/go/platform/outbox) gọi định kỳ để luôn có sẵn partition 3 tháng tới.
CREATE FUNCTION maintain_partitions() RETURNS int
    LANGUAGE sql
    SET search_path FROM CURRENT
AS $$
    SELECT ensure_monthly_partitions('movements', 3)
$$;
-- +goose StatementEnd

SELECT maintain_partitions();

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

-- +goose Down
DROP FUNCTION maintain_partitions();
DROP FUNCTION ensure_monthly_partitions(regclass, int);
DROP TABLE processed_events;
DROP TABLE outbox;
DROP TABLE movements;
DROP TABLE reservation_items;
DROP TABLE reservations;
DROP TABLE stocks;
DROP TABLE warehouses;
