CREATE TABLE payments (
    id                       BIGINT         PRIMARY KEY, -- Snowflake
    order_id                 VARCHAR(36)    NOT NULL UNIQUE,
    customer_id              VARCHAR(64),
    amount                   NUMERIC(19, 4) NOT NULL CHECK (amount > 0),
    -- Tổng đã hoàn (hoàn một phần cộng dồn); không vượt amount.
    refunded_amount          NUMERIC(19, 4) NOT NULL DEFAULT 0,
    currency                 VARCHAR(3)     NOT NULL,
    method                   VARCHAR(32)    NOT NULL,
    provider                 VARCHAR(32)    NOT NULL,
    provider_ref             VARCHAR(255),
    status                   VARCHAR(16)    NOT NULL,
    redirect_url             VARCHAR(4096),
    failure_reason           TEXT,
    -- ADR 0016: authorization của đối tác trả góp (AFFIRM, KLARNA, AFTERPAY) hết hạn sớm hơn thẻ: lưu hạn chót
    -- capture để theo dõi đơn treo.
    authorization_expires_at TIMESTAMPTZ,
    created_at               TIMESTAMPTZ    NOT NULL,
    updated_at               TIMESTAMPTZ    NOT NULL,
    version                  BIGINT         NOT NULL DEFAULT 0,
    CONSTRAINT payments_status_chk CHECK (status IN
        ('INITIATED', 'PENDING_ACTION', 'AUTHORIZED', 'CAPTURED', 'DECLINED', 'VOIDED', 'REFUNDED')),
    CONSTRAINT payments_refunded_amount_chk CHECK (refunded_amount >= 0 AND refunded_amount <= amount)
);

CREATE INDEX payments_provider_ref ON payments (provider, provider_ref) WHERE provider_ref IS NOT NULL;
CREATE INDEX payments_authorization_expires_at ON payments (authorization_expires_at)
    WHERE status = 'AUTHORIZED' AND authorization_expires_at IS NOT NULL;

CREATE TABLE payment_refunds (
    refund_id  VARCHAR(64)    PRIMARY KEY,
    payment_id BIGINT         NOT NULL REFERENCES payments (id),
    order_id   VARCHAR(36)    NOT NULL,
    amount     NUMERIC(19, 4) NOT NULL CHECK (amount > 0),
    currency   VARCHAR(3)     NOT NULL,
    reason     TEXT,
    created_at TIMESTAMPTZ    NOT NULL
);
CREATE INDEX payment_refunds_order ON payment_refunds (order_id);
