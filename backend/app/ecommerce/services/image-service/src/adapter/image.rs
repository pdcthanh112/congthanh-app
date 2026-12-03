use std::io::Cursor;
use std::sync::Arc;
use std::time::Duration;

use bytes::Bytes;
use fast_image_resize::images::Image;
use fast_image_resize::{FilterType, PixelType, ResizeAlg, ResizeOptions, Resizer};
use image::codecs::jpeg::JpegEncoder;
use image::codecs::png::PngEncoder;
use image::{DynamicImage, ImageDecoder, ImageEncoder, ImageReader, Limits, RgbaImage};
use tokio::sync::Semaphore;

use crate::app::{self, AppError, ImageRenderer};
use crate::domain::{self, Dimensions, MAX_PIXELS, OutputFormat, ResizeRequest};

/// Giới hạn bộ nhớ khi giải mã (RGBA 4 byte/điểm ảnh cho số điểm ảnh tối đa của domain).
const MAX_DECODE_BYTES: u64 = MAX_PIXELS * 4;

#[derive(Clone)]
pub struct Renderer {
    permits: Arc<Semaphore>,
    queue_timeout: Duration,
}

impl Renderer {
    /// `concurrency`: số ảnh thu nhỏ cùng lúc (thường bằng số CPU). Chờ quá `queue_timeout` thì trả `Busy`.
    pub fn new(concurrency: usize, queue_timeout: Duration) -> Self {
        Self {
            permits: Arc::new(Semaphore::new(concurrency.max(1))),
            queue_timeout,
        }
    }
}

impl ImageRenderer for Renderer {
    async fn render(&self, source: Bytes, request: ResizeRequest, format: OutputFormat) -> Result<Bytes, AppError> {
        let permit = tokio::time::timeout(self.queue_timeout, self.permits.clone().acquire_owned())
            .await
            .map_err(|_| AppError::Busy)?
            .map_err(|_| AppError::Busy)?;
        // Giải mã và thu nhỏ tốn CPU: chạy trên luồng blocking để không chặn runtime async.
        tokio::task::spawn_blocking(move || {
            let _permit = permit;
            render_blocking(&source, &request, format)
        })
        .await
        .map_err(|error| AppError::Unavailable(format!("render task failed: {error}")))?
    }
}

fn render_blocking(source: &[u8], request: &ResizeRequest, format: OutputFormat) -> Result<Bytes, AppError> {
    let image = decode(source)?;
    let original = Dimensions {
        width: image.width(),
        height: image.height(),
    };
    let plan = app::plan_for(original, request)?;
    let source_image = Image::from_vec_u8(
        original.width,
        original.height,
        image.into_rgba8().into_raw(),
        PixelType::U8x4,
    )
    .map_err(|error| invalid_image(format!("invalid pixel buffer: {error}")))?;
    let mut target_image = Image::new(plan.output.width, plan.output.height, PixelType::U8x4);
    let (crop_x, crop_y, crop_width, crop_height) = plan.crop;
    let options = ResizeOptions::new()
        .resize_alg(ResizeAlg::Convolution(FilterType::Lanczos3))
        .crop(
            f64::from(crop_x),
            f64::from(crop_y),
            f64::from(crop_width),
            f64::from(crop_height),
        );
    Resizer::new()
        .resize(&source_image, &mut target_image, &options)
        .map_err(|error| invalid_image(format!("resize: {error}")))?;
    encode(target_image.into_vec(), plan.output, format, request.quality)
}

fn encode(rgba: Vec<u8>, size: Dimensions, format: OutputFormat, quality: u8) -> Result<Bytes, AppError> {
    let failed = |error: image::ImageError| AppError::Unavailable(format!("encode: {error}"));
    match format {
        OutputFormat::Webp => Ok(Bytes::from(
            webp::Encoder::from_rgba(&rgba, size.width, size.height)
                .encode(f32::from(quality))
                .to_vec(),
        )),
        OutputFormat::Png => {
            let mut encoded = Vec::new();
            PngEncoder::new(&mut encoded)
                .write_image(&rgba, size.width, size.height, image::ExtendedColorType::Rgba8)
                .map_err(failed)?;
            Ok(Bytes::from(encoded))
        }
        OutputFormat::Jpeg => {
            // JPEG không có kênh alpha: bỏ alpha (ảnh nguồn JPEG vốn không trong suốt).
            let rgba = RgbaImage::from_raw(size.width, size.height, rgba)
                .ok_or_else(|| AppError::Unavailable("pixel buffer size mismatch".into()))?;
            let rgb = DynamicImage::ImageRgba8(rgba).into_rgb8();
            let mut encoded = Vec::new();
            JpegEncoder::new_with_quality(&mut encoded, quality)
                .encode_image(&rgb)
                .map_err(failed)?;
            Ok(Bytes::from(encoded))
        }
    }
}

/// Giải mã có giới hạn bộ nhớ, kiểm kích thước trước khi bung điểm ảnh, và xoay theo EXIF (ảnh chụp điện thoại).
fn decode(data: &[u8]) -> Result<DynamicImage, AppError> {
    let rejected = |error: image::ImageError| invalid_image(format!("cannot decode image: {error}"));
    let mut reader = ImageReader::new(Cursor::new(data))
        .with_guessed_format()
        .map_err(|error| invalid_image(error.to_string()))?;
    let mut limits = Limits::default();
    limits.max_alloc = Some(MAX_DECODE_BYTES);
    reader.limits(limits);
    let mut decoder = reader.into_decoder().map_err(rejected)?;
    let (width, height) = decoder.dimensions();
    domain::ensure_decodable(Dimensions { width, height })?;
    let orientation = decoder.orientation().map_err(rejected)?;
    let mut image = DynamicImage::from_decoder(decoder).map_err(rejected)?;
    image.apply_orientation(orientation);
    Ok(image)
}

/// Ảnh hỏng là lỗi của dữ liệu đầu vào, không phải lỗi hạ tầng.
fn invalid_image(reason: String) -> AppError {
    AppError::Invalid(domain::DomainError::NotResizable(reason))
}

#[cfg(test)]
mod tests {
    use image::ImageFormat;

    use super::*;
    use crate::domain::{DEFAULT_QUALITY, Fit};

    fn png(width: u32, height: u32) -> Bytes {
        let generated = RgbaImage::from_fn(width, height, |column, row| {
            image::Rgba([(column % 256) as u8, (row % 256) as u8, 128, 255])
        });
        let mut buffer = Cursor::new(Vec::new());
        generated.write_to(&mut buffer, ImageFormat::Png).unwrap();
        Bytes::from(buffer.into_inner())
    }

    fn resize(width: Option<u32>, height: Option<u32>, fit: Fit) -> ResizeRequest {
        ResizeRequest {
            width,
            height,
            fit,
            format: None,
            quality: DEFAULT_QUALITY,
        }
    }

    async fn render(source: Bytes, request: ResizeRequest, format: OutputFormat) -> DynamicImage {
        let rendered = Renderer::new(2, Duration::from_secs(5))
            .render(source, request, format)
            .await
            .unwrap();
        image::load_from_memory(&rendered).unwrap()
    }

    #[tokio::test]
    async fn resizes_real_png_to_webp_at_requested_size() {
        let decoded = render(
            png(2000, 1000),
            resize(Some(640), None, Fit::Inside),
            OutputFormat::Webp,
        )
        .await;
        assert_eq!((decoded.width(), decoded.height()), (640, 320));
    }

    #[tokio::test]
    async fn cover_produces_square_jpeg() {
        let decoded = render(
            png(2000, 1000),
            resize(Some(256), Some(256), Fit::Cover),
            OutputFormat::Jpeg,
        )
        .await;
        assert_eq!((decoded.width(), decoded.height()), (256, 256));
    }

    #[tokio::test]
    async fn rejects_data_that_is_not_an_image() {
        let err = Renderer::new(1, Duration::from_secs(1))
            .render(
                Bytes::from_static(b"nope"),
                resize(Some(16), None, Fit::Inside),
                OutputFormat::Png,
            )
            .await
            .err()
            .unwrap();
        assert!(matches!(err, AppError::Invalid(_)));
    }
}
