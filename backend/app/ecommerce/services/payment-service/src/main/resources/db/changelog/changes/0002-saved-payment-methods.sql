-- Thẻ khách lưu ở cổng thanh toán: chỉ giữ tham chiếu của cổng và thông tin hiển thị, không giữ số thẻ.
CREATE TABLE payment_customers (
    customer_id           VARCHAR(64)  NOT NULL,
    provider              VARCHAR(32)  NOT NULL,
    provider_customer_ref VARCHAR(255) NOT NULL UNIQUE,
    created_at            TIMESTAMPTZ  NOT NULL,
    PRIMARY KEY (customer_id, provider)
);

CREATE TABLE saved_payment_methods (
    id                    BIGINT       PRIMARY KEY, -- Snowflake
    customer_id           VARCHAR(64)  NOT NULL,
    provider              VARCHAR(32)  NOT NULL,
    provider_customer_ref VARCHAR(255) NOT NULL,
    provider_method_ref   VARCHAR(255) NOT NULL,
    brand                 VARCHAR(32),
    last4                 VARCHAR(4),
    exp_month             SMALLINT     NOT NULL CHECK (exp_month BETWEEN 0 AND 12),
    exp_year              SMALLINT     NOT NULL CHECK (exp_year >= 0),
    is_default            BOOLEAN      NOT NULL DEFAULT false,
    created_at            TIMESTAMPTZ  NOT NULL,
    UNIQUE (provider, provider_method_ref),
    FOREIGN KEY (customer_id, provider) REFERENCES payment_customers (customer_id, provider)
);
CREATE INDEX saved_payment_methods_customer ON saved_payment_methods (customer_id, created_at);
-- Mỗi khách tối đa một thẻ mặc định.
CREATE UNIQUE INDEX saved_payment_methods_one_default ON saved_payment_methods (customer_id) WHERE is_default;
