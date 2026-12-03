use std::future::Future;

use bytes::Bytes;

use crate::domain::{self, DomainError, OutputFormat, Plan, RawRequest, ResizeRequest};

#[derive(Debug, Clone)]
pub struct StoredObject {
    pub bytes: Bytes,
    pub content_type: String,
    pub etag: Option<String>,
}

#[derive(Debug, Clone)]
pub struct ImageResponse {
    pub bytes: Bytes,
    pub content_type: String,
    pub etag: Option<String>,
    pub vary_accept: bool,
}

#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("{0}")]
    Invalid(#[from] DomainError),
    #[error("image not found")]
    NotFound,

    #[error("too many concurrent resizes")]
    Busy,
    #[error("{0}")]
    Unavailable(String),
}

pub trait ObjectStore: Send + Sync {
    /// `Ok(None)` khi không có file; file lớn hơn `MAX_SOURCE_BYTES` trả lỗi `Invalid`.
    fn get(&self, key: &str) -> impl Future<Output = Result<Option<StoredObject>, AppError>> + Send;
}

/// Giải mã, cắt/thu nhỏ theo kế hoạch của domain rồi mã hoá. Việc nặng CPU: hiện thực tự giới hạn số việc chạy
/// đồng thời và chạy ngoài luồng async.
pub trait ImageRenderer: Send + Sync {
    fn render(
        &self,
        source: Bytes,
        request: ResizeRequest,
        format: OutputFormat,
    ) -> impl Future<Output = Result<Bytes, AppError>> + Send;
}

/// Tham số cấu hình của use case.
pub struct ServeOptions {
    pub allowed_sizes: Vec<u32>,
}

pub struct ServeImage<S, R> {
    store: S,
    renderer: R,
    options: ServeOptions,
}

impl<S: ObjectStore, R: ImageRenderer> ServeImage<S, R> {
    pub fn new(store: S, renderer: R, options: ServeOptions) -> Self {
        Self {
            store,
            renderer,
            options,
        }
    }

    /// Không có width, height, format: trả nguyên file gốc (không giải mã). Chỉ phục vụ file ảnh; file khác coi như không có.
    pub async fn serve(&self, key: &str, raw: &RawRequest, accept: &str) -> Result<ImageResponse, AppError> {
        domain::validate_key(key)?;
        let request = ResizeRequest::parse(raw, &self.options.allowed_sizes)?;
        let object = self.store.get(key).await?.ok_or(AppError::NotFound)?;
        if !domain::is_image(&object.content_type) {
            return Err(AppError::NotFound);
        }
        let Some(request) = request else {
            return Ok(ImageResponse {
                bytes: object.bytes,
                content_type: object.content_type,
                etag: object.etag,
                vary_accept: false,
            });
        };
        domain::ensure_resizable(&object.content_type)?;
        let (format, vary_accept) = domain::choose_format(request.format, accept, &object.content_type);
        let etag = object
            .etag
            .as_deref()
            .map(|source_etag| variant_etag(source_etag, &request, format));
        let bytes = self.renderer.render(object.bytes, request, format).await?;
        Ok(ImageResponse {
            bytes,
            content_type: format.content_type().to_owned(),
            etag,
            vary_accept,
        })
    }
}

/// ETag của bản thu nhỏ: ETag gốc + tham số, để CDN/trình duyệt dùng If-None-Match.
fn variant_etag(source: &str, request: &ResizeRequest, format: OutputFormat) -> String {
    let source = source.trim_matches('"');
    let length = |value: Option<u32>| value.map_or_else(|| "-".to_owned(), |pixels| pixels.to_string());
    format!(
        "\"{source}-{}x{}-{:?}-{:?}-q{}\"",
        length(request.width),
        length(request.height),
        request.fit,
        format,
        request.quality
    )
}

/// Dùng lại kế hoạch của domain cho renderer (để adapter không tự tính kích thước).
pub fn plan_for(original: domain::Dimensions, request: &ResizeRequest) -> Result<Plan, AppError> {
    Ok(domain::plan(original, request)?)
}

#[cfg(test)]
mod tests {
    use std::collections::HashMap;
    use std::sync::Mutex;

    use super::*;
    use crate::domain::DEFAULT_ALLOWED_SIZES;

    #[derive(Default)]
    struct FakeStore(HashMap<String, StoredObject>);

    impl ObjectStore for FakeStore {
        async fn get(&self, key: &str) -> Result<Option<StoredObject>, AppError> {
            Ok(self.0.get(key).cloned())
        }
    }

    #[derive(Default)]
    struct FakeRenderer(Mutex<Vec<(ResizeRequest, OutputFormat)>>);

    impl ImageRenderer for FakeRenderer {
        async fn render(&self, _: Bytes, request: ResizeRequest, format: OutputFormat) -> Result<Bytes, AppError> {
            self.0.lock().unwrap().push((request, format));
            Ok(Bytes::from(format!("{format:?}")))
        }
    }

    fn build_use_case() -> ServeImage<FakeStore, FakeRenderer> {
        let mut files = HashMap::new();
        let file = |content_type: &str| StoredObject {
            bytes: Bytes::from_static(b"original"),
            content_type: content_type.into(),
            etag: Some("\"abc\"".into()),
        };
        files.insert("p/1.jpg".to_owned(), file("image/jpeg"));
        files.insert("p/2.avif".to_owned(), file("image/avif"));
        files.insert("chat/3.pdf".to_owned(), file("application/pdf"));
        ServeImage::new(
            FakeStore(files),
            FakeRenderer::default(),
            ServeOptions {
                allowed_sizes: DEFAULT_ALLOWED_SIZES.to_vec(),
            },
        )
    }

    fn width(pixels: u32) -> RawRequest {
        RawRequest {
            width: Some(pixels),
            ..Default::default()
        }
    }

    #[tokio::test]
    async fn without_size_returns_original_bytes_without_decoding() {
        let use_case = build_use_case();

        let served = use_case
            .serve("p/1.jpg", &RawRequest::default(), "image/webp")
            .await
            .unwrap();

        assert_eq!(served.bytes, Bytes::from_static(b"original"));
        assert_eq!(served.content_type, "image/jpeg");
        assert!(!served.vary_accept);
        assert!(use_case.renderer.0.lock().unwrap().is_empty());
    }

    #[tokio::test]
    async fn with_size_resizes_and_returns_webp_when_accepted() {
        let use_case = build_use_case();

        let served = use_case.serve("p/1.jpg", &width(640), "image/webp,*/*").await.unwrap();

        assert_eq!(served.content_type, "image/webp");
        assert!(served.vary_accept);
        assert_eq!(served.etag.as_deref(), Some("\"abc-640x--Inside-Webp-q80\""));
        assert_eq!(use_case.renderer.0.lock().unwrap()[0].0.width, Some(640));
    }

    #[tokio::test]
    async fn avif_is_served_as_is_but_cannot_be_resized() {
        let use_case = build_use_case();
        assert!(use_case.serve("p/2.avif", &RawRequest::default(), "").await.is_ok());
        assert!(matches!(
            use_case.serve("p/2.avif", &width(640), "").await,
            Err(AppError::Invalid(DomainError::NotResizable(_)))
        ));
    }

    #[tokio::test]
    async fn non_image_or_missing_file_is_not_found() {
        let use_case = build_use_case();
        assert!(matches!(
            use_case.serve("chat/3.pdf", &RawRequest::default(), "").await,
            Err(AppError::NotFound)
        ));
        assert!(matches!(
            use_case.serve("p/none.jpg", &RawRequest::default(), "").await,
            Err(AppError::NotFound)
        ));
    }

    #[tokio::test]
    async fn disallowed_size_and_invalid_key_are_rejected_before_reading_storage() {
        let use_case = build_use_case();
        assert!(matches!(
            use_case.serve("p/1.jpg", &width(500), "").await,
            Err(AppError::Invalid(DomainError::SizeNotAllowed(500)))
        ));
        assert!(matches!(
            use_case.serve("../secret", &RawRequest::default(), "").await,
            Err(AppError::Invalid(DomainError::InvalidKey))
        ));
    }
}
