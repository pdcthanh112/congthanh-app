//! ObjectStore trên S3/MinIO/R2 bằng crate `object_store`. Chỉ đọc: image-service không ghi gì lên bucket.

use std::sync::Arc;

use object_store::aws::AmazonS3Builder;
use object_store::path::Path;
use object_store::{Attribute, ObjectStore as _};

use crate::app::{AppError, ObjectStore, StoredObject};
use crate::domain::{DomainError, MAX_SOURCE_BYTES};

const HEALTH_KEY: &str = ".image-service-health";

pub struct S3Config {
    pub bucket: String,
    pub region: String,
    /// Trống = AWS S3 (credential từ IRSA/biến AWS_*); có giá trị = MinIO/R2 (path-style).
    pub endpoint: Option<String>,
    pub access_key: Option<String>,
    pub secret_key: Option<String>,
}

#[derive(Clone)]
pub struct S3Store {
    inner: Arc<dyn object_store::ObjectStore>,
}

impl S3Store {
    pub fn new(cfg: S3Config) -> anyhow::Result<Self> {
        let mut builder = AmazonS3Builder::from_env()
            .with_bucket_name(cfg.bucket)
            .with_region(cfg.region);
        if let Some(endpoint) = cfg.endpoint {
            let allow_http = endpoint.starts_with("http://");
            builder = builder
                .with_endpoint(endpoint)
                .with_virtual_hosted_style_request(false)
                .with_allow_http(allow_http);
        }
        if let (Some(key), Some(secret)) = (cfg.access_key, cfg.secret_key) {
            builder = builder.with_access_key_id(key).with_secret_access_key(secret);
        }
        Ok(Self {
            inner: Arc::new(builder.build()?),
        })
    }

    /// Kiểm tra truy cập bucket cho /health/ready: HEAD một khoá không tồn tại, "không có" nghĩa là bucket trả lời được.
    pub async fn ping(&self) -> bool {
        match self.inner.head(&Path::from(HEALTH_KEY)).await {
            Ok(_) | Err(object_store::Error::NotFound { .. }) => true,
            Err(_) => false,
        }
    }
}

impl ObjectStore for S3Store {
    async fn get(&self, key: &str) -> Result<Option<StoredObject>, AppError> {
        let result = match self.inner.get(&Path::from(key)).await {
            Ok(found) => found,
            Err(object_store::Error::NotFound { .. }) => return Ok(None),
            Err(error) => return Err(unavailable(error)),
        };
        if result.meta.size > MAX_SOURCE_BYTES {
            return Err(AppError::Invalid(DomainError::SourceTooLarge(result.meta.size)));
        }
        let content_type = result
            .attributes
            .get(&Attribute::ContentType)
            .map(|value| value.to_string())
            .unwrap_or_else(|| guess_content_type(key).to_owned());
        let etag = result.meta.e_tag.clone();
        let bytes = result.bytes().await.map_err(unavailable)?;
        Ok(Some(StoredObject {
            bytes,
            content_type,
            etag,
        }))
    }
}

/// Bucket không trả Content-Type (một số cấu hình MinIO): đoán theo đuôi file mà media-service đặt.
fn guess_content_type(key: &str) -> &'static str {
    match key.rsplit('.').next().map(str::to_ascii_lowercase).as_deref() {
        Some("jpg" | "jpeg") => "image/jpeg",
        Some("png") => "image/png",
        Some("webp") => "image/webp",
        Some("avif") => "image/avif",
        _ => "application/octet-stream",
    }
}

fn unavailable(error: object_store::Error) -> AppError {
    AppError::Unavailable(format!("object storage: {error}"))
}
