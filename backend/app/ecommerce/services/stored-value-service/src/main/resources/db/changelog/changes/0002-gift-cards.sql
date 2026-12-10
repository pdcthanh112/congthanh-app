CREATE TABLE gift_cards (
    id          BIGINT         PRIMARY KEY,
    fingerprint CHAR(64)       NOT NULL UNIQUE,
    last4       VARCHAR(4)     NOT NULL,
    amount      NUMERIC(19, 4) NOT NULL CHECK (amount > 0),
    currency    VARCHAR(3)     NOT NULL,
    reference   VARCHAR(128)   NOT NULL UNIQUE,
    status      VARCHAR(8)     NOT NULL CHECK (status IN ('ACTIVE', 'REDEEMED', 'VOID')),
    redeemed_by VARCHAR(64),
    redeemed_at TIMESTAMPTZ,
    expires_at  TIMESTAMPTZ,
    created_at  TIMESTAMPTZ    NOT NULL,
    CHECK ((status = 'REDEEMED') = (redeemed_by IS NOT NULL AND redeemed_at IS NOT NULL))
);
