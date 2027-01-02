-- +goose Up
-- Metadata file người dùng tải lên. Nội dung nằm ở object storage (S3/R2/MinIO), service chỉ cấp URL ký sẵn.
CREATE TABLE media (
    id            BIGINT PRIMARY KEY,
    owner_id      TEXT        NOT NULL,
    purpose       TEXT        NOT NULL CONSTRAINT media_purpose_chk
        CHECK (purpose IN ('PRODUCT_IMAGE', 'REVIEW', 'AVATAR', 'CHAT', 'BANNER', 'CATEGORY_IMAGE')),
    object_key    TEXT        NOT NULL UNIQUE,
    file_name     TEXT        NOT NULL,
    content_type  TEXT        NOT NULL,
    size_bytes    BIGINT      NOT NULL CONSTRAINT media_size_bytes_chk CHECK (size_bytes > 0),
    status        TEXT        NOT NULL DEFAULT 'PENDING' CONSTRAINT media_status_chk CHECK (status IN ('PENDING', 'READY')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at  TIMESTAMPTZ,
    -- File READY phải có thời điểm hoàn tất.
    CONSTRAINT media_completed_at_chk CHECK (status <> 'READY' OR completed_at IS NOT NULL)
);
CREATE INDEX media_owner ON media (owner_id, created_at DESC);
CREATE INDEX media_pending ON media (created_at) WHERE status = 'PENDING';

-- +goose Down
DROP TABLE media;
