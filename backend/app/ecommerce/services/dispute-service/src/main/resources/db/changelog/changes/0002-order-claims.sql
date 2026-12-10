--liquibase formatted sql

--changeset dispute-service:0002-order-claims
-- Khiếu nại khách tự mở cho đơn của mình, CSKH xử lý trước khi khách phải đi chargeback.
CREATE TABLE order_claims (
    id              BIGINT        PRIMARY KEY, -- Snowflake
    order_id        VARCHAR(36)   NOT NULL,
    customer_id     VARCHAR(64)   NOT NULL,
    type            VARCHAR(24)   NOT NULL
        CHECK (type IN ('NOT_RECEIVED', 'DAMAGED', 'WRONG_ITEM', 'NOT_AS_DESCRIBED', 'OTHER')),
    description     VARCHAR(2000) NOT NULL CHECK (length(description) >= 10),
    status          VARCHAR(16)   NOT NULL CHECK (status IN ('OPEN', 'RESOLVED', 'REJECTED')),
    resolution_note VARCHAR(2000),
    resolved_by     VARCHAR(64),
    created_at      TIMESTAMPTZ   NOT NULL,
    updated_at      TIMESTAMPTZ   NOT NULL,
    CONSTRAINT order_claims_closed_chk CHECK (status = 'OPEN' OR resolution_note IS NOT NULL)
);
CREATE INDEX order_claims_customer ON order_claims (customer_id, created_at DESC);
CREATE INDEX order_claims_status ON order_claims (status, created_at);
-- Mỗi đơn tối đa một khiếu nại đang mở.
CREATE UNIQUE INDEX order_claims_one_open ON order_claims (order_id) WHERE status = 'OPEN';
--rollback DROP TABLE order_claims;
