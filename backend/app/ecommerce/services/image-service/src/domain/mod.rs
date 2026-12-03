/// Ảnh lớn hơn số điểm ảnh này bị từ chối để chặn "bom giải nén" (file nhỏ nhưng bung ra hàng GB bộ nhớ).
pub const MAX_PIXELS: u64 = 50_000_000;

/// File gốc lớn hơn mức này không được giải mã (media-service cho ảnh tối đa 10 MB, đánh giá 50 MB gồm cả video).
pub const MAX_SOURCE_BYTES: u64 = 50 * 1024 * 1024;

/// Chất lượng mặc định khi mã hoá lại (WebP/JPEG).
pub const DEFAULT_QUALITY: u8 = 80;

/// Kích thước cho phép mặc định: bằng các cỡ mặc định của next/image (`imageSizes` + `deviceSizes`) để storefront
/// dùng được ngay. Giới hạn tập kích thước để cache CDN có ích và không ai ép server thu nhỏ hàng nghìn cỡ khác nhau.
pub const DEFAULT_ALLOWED_SIZES: [u32; 16] = [
    16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840,
];

/// Kiểu file thu nhỏ được. AVIF chưa giải mã được (cần thư viện C dav1d) nên chỉ trả nguyên bản.
const RESIZABLE_TYPES: [&str; 3] = ["image/jpeg", "image/png", "image/webp"];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Dimensions {
    pub width: u32,
    pub height: u32,
}

impl Dimensions {
    pub fn pixels(self) -> u64 {
        u64::from(self.width) * u64::from(self.height)
    }
}

/// Cách đưa ảnh vào khung `w` x `h` khi có đủ cả hai.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Fit {
    /// Thu nhỏ để nằm trọn trong khung, giữ tỉ lệ (mặc định).
    Inside,
    /// Phủ kín khung rồi cắt phần thừa ở giữa (ảnh vuông cho thẻ sản phẩm, avatar).
    Cover,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OutputFormat {
    Webp,
    Jpeg,
    Png,
}

impl OutputFormat {
    pub fn content_type(self) -> &'static str {
        match self {
            OutputFormat::Webp => "image/webp",
            OutputFormat::Jpeg => "image/jpeg",
            OutputFormat::Png => "image/png",
        }
    }
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct RawRequest {
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub fit: Option<String>,
    pub format: Option<String>,
    pub quality: Option<u8>,
}

/// Yêu cầu thu nhỏ hợp lệ. `None` ở `ResizeRequest::parse` nghĩa là trả ảnh gốc.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ResizeRequest {
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub fit: Fit,
    /// `None` = chọn theo header Accept và định dạng gốc.
    pub format: Option<OutputFormat>,
    pub quality: u8,
}

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum DomainError {
    #[error("invalid object key")]
    InvalidKey,
    #[error("size {0} is not allowed")]
    SizeNotAllowed(u32),
    #[error("unknown fit {0}, expected inside or cover")]
    UnknownFit(String),
    #[error("unknown format {0}, expected webp, jpeg or png")]
    UnknownFormat(String),
    #[error("quality must be between 1 and 100")]
    InvalidQuality,
    #[error("content type {0} cannot be resized")]
    NotResizable(String),
    #[error("image has no pixels")]
    Empty,
    #[error("image is too large: {0} pixels (max {MAX_PIXELS})")]
    TooLarge(u64),
    #[error("source file is too large: {0} bytes (max {MAX_SOURCE_BYTES})")]
    SourceTooLarge(u64),
}

impl ResizeRequest {
    /// `Ok(None)` khi không có w, h, format: trả đúng file gốc, không giải mã.
    pub fn parse(raw: &RawRequest, allowed_sizes: &[u32]) -> Result<Option<Self>, DomainError> {
        if raw.width.is_none() && raw.height.is_none() && raw.format.is_none() {
            return Ok(None);
        }
        for size in [raw.width, raw.height].into_iter().flatten() {
            if !allowed_sizes.contains(&size) {
                return Err(DomainError::SizeNotAllowed(size));
            }
        }
        let fit = match raw.fit.as_deref() {
            None | Some("inside") => Fit::Inside,
            Some("cover") => Fit::Cover,
            Some(other) => return Err(DomainError::UnknownFit(other.to_owned())),
        };
        let format = match raw.format.as_deref() {
            None => None,
            Some("webp") => Some(OutputFormat::Webp),
            Some("jpeg" | "jpg") => Some(OutputFormat::Jpeg),
            Some("png") => Some(OutputFormat::Png),
            Some(other) => return Err(DomainError::UnknownFormat(other.to_owned())),
        };
        let quality = raw.quality.unwrap_or(DEFAULT_QUALITY);
        if !(1..=100).contains(&quality) {
            return Err(DomainError::InvalidQuality);
        }
        Ok(Some(Self {
            width: raw.width,
            height: raw.height,
            fit,
            format,
            quality,
        }))
    }
}

/// Khoá object an toàn: không rỗng, không bắt đầu bằng `/`, không có `..` hay ký tự điều khiển.
pub fn validate_key(key: &str) -> Result<(), DomainError> {
    let invalid = key.is_empty()
        || key.starts_with('/')
        || key
            .split('/')
            .any(|part| part.is_empty() || part == "." || part == "..")
        || key.chars().any(char::is_control);
    if invalid { Err(DomainError::InvalidKey) } else { Ok(()) }
}

/// true với mọi ảnh (kể cả AVIF): được trả nguyên bản. File không phải ảnh (PDF, video) không phục vụ qua đây.
pub fn is_image(content_type: &str) -> bool {
    content_type.trim().to_ascii_lowercase().starts_with("image/")
}

pub fn ensure_resizable(content_type: &str) -> Result<(), DomainError> {
    let normalized = content_type.trim().to_ascii_lowercase();
    if RESIZABLE_TYPES.contains(&normalized.as_str()) {
        Ok(())
    } else {
        Err(DomainError::NotResizable(normalized))
    }
}

/// Kiểm tra kích thước ảnh gốc trước khi giải mã toàn bộ.
pub fn ensure_decodable(original: Dimensions) -> Result<(), DomainError> {
    if original.width == 0 || original.height == 0 {
        return Err(DomainError::Empty);
    }
    if original.pixels() > MAX_PIXELS {
        return Err(DomainError::TooLarge(original.pixels()));
    }
    Ok(())
}

/// Kích thước đầu ra và vùng cắt (với `Cover`). Không bao giờ phóng to: khung lớn hơn ảnh gốc thì giữ cỡ gốc.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Plan {
    /// Vùng lấy từ ảnh gốc (x, y, rộng, cao).
    pub crop: (u32, u32, u32, u32),
    pub output: Dimensions,
}

pub fn plan(original: Dimensions, request: &ResizeRequest) -> Result<Plan, DomainError> {
    ensure_decodable(original)?;
    let full = (0, 0, original.width, original.height);
    let (original_width, original_height) = (f64::from(original.width), f64::from(original.height));
    let output = match (request.width, request.height, request.fit) {
        (None, None, _) => original,
        (Some(width), None, _) => fit_inside(original, f64::from(width) / original_width),
        (None, Some(height), _) => fit_inside(original, f64::from(height) / original_height),
        (Some(width), Some(height), Fit::Inside) => fit_inside(
            original,
            (f64::from(width) / original_width).min(f64::from(height) / original_height),
        ),
        (Some(width), Some(height), Fit::Cover) => return Ok(plan_cover(original, width, height)),
    };
    Ok(Plan { crop: full, output })
}

/// Thu nhỏ theo tỉ lệ, chặn ở 1 (không phóng to) và không để cạnh nào về 0.
fn fit_inside(original: Dimensions, ratio: f64) -> Dimensions {
    let ratio = ratio.min(1.0);
    let scale = |length: u32| ((f64::from(length) * ratio).round() as u32).max(1);
    Dimensions {
        width: scale(original.width),
        height: scale(original.height),
    }
}

/// Cắt giữa theo tỉ lệ khung rồi thu nhỏ; khung lớn hơn ảnh thì thu khung lại theo đúng tỉ lệ.
fn plan_cover(original: Dimensions, frame_width: u32, frame_height: u32) -> Plan {
    let frame_ratio = f64::from(frame_width) / f64::from(frame_height);
    let (original_width, original_height) = (f64::from(original.width), f64::from(original.height));
    let (crop_width, crop_height) = if original_width / original_height > frame_ratio {
        ((original_height * frame_ratio).round(), original_height)
    } else {
        (original_width, (original_width / frame_ratio).round())
    };
    let (crop_width, crop_height) = (
        (crop_width as u32).clamp(1, original.width),
        (crop_height as u32).clamp(1, original.height),
    );
    let crop = (
        (original.width - crop_width) / 2,
        (original.height - crop_height) / 2,
        crop_width,
        crop_height,
    );
    let shrink = (f64::from(frame_width) / f64::from(crop_width)).min(1.0);
    let output = Dimensions {
        width: ((f64::from(crop_width) * shrink).round() as u32).max(1),
        height: ((f64::from(crop_height) * shrink).round() as u32).max(1),
    };
    Plan { crop, output }
}

pub fn choose_format(requested: Option<OutputFormat>, accept: &str, source_type: &str) -> (OutputFormat, bool) {
    if let Some(format) = requested {
        return (format, false);
    }
    if accept.contains("image/webp") {
        return (OutputFormat::Webp, true);
    }
    let fallback = if source_type.eq_ignore_ascii_case("image/png") {
        OutputFormat::Png
    } else {
        OutputFormat::Jpeg
    };
    (fallback, true)
}

#[cfg(test)]
mod tests {
    use super::*;

    const fn dims(width: u32, height: u32) -> Dimensions {
        Dimensions { width, height }
    }

    fn raw(width: Option<u32>, height: Option<u32>) -> RawRequest {
        RawRequest {
            width,
            height,
            ..Default::default()
        }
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

    #[test]
    fn without_parameters_returns_original() {
        assert_eq!(
            ResizeRequest::parse(&RawRequest::default(), &DEFAULT_ALLOWED_SIZES),
            Ok(None)
        );
    }

    #[test]
    fn rejects_size_outside_allowed_list() {
        assert_eq!(
            ResizeRequest::parse(&raw(Some(481), None), &DEFAULT_ALLOWED_SIZES),
            Err(DomainError::SizeNotAllowed(481))
        );
        assert!(
            ResizeRequest::parse(&raw(Some(640), Some(384)), &DEFAULT_ALLOWED_SIZES)
                .unwrap()
                .is_some()
        );
    }

    #[test]
    fn rejects_invalid_fit_format_and_quality() {
        let mut request = raw(Some(640), None);
        request.fit = Some("stretch".into());
        assert_eq!(
            ResizeRequest::parse(&request, &DEFAULT_ALLOWED_SIZES),
            Err(DomainError::UnknownFit("stretch".into()))
        );
        let mut request = raw(Some(640), None);
        request.format = Some("gif".into());
        assert_eq!(
            ResizeRequest::parse(&request, &DEFAULT_ALLOWED_SIZES),
            Err(DomainError::UnknownFormat("gif".into()))
        );
        let mut request = raw(Some(640), None);
        request.quality = Some(0);
        assert_eq!(
            ResizeRequest::parse(&request, &DEFAULT_ALLOWED_SIZES),
            Err(DomainError::InvalidQuality)
        );
    }

    #[test]
    fn width_only_keeps_aspect_ratio() {
        let planned = plan(dims(4000, 2000), &resize(Some(640), None, Fit::Inside)).unwrap();
        assert_eq!(planned.output, dims(640, 320));
        assert_eq!(planned.crop, (0, 0, 4000, 2000));
    }

    #[test]
    fn never_upscales_small_image() {
        assert_eq!(
            plan(dims(300, 200), &resize(Some(1920), None, Fit::Inside))
                .unwrap()
                .output,
            dims(300, 200)
        );
    }

    #[test]
    fn inside_fits_within_frame() {
        assert_eq!(
            plan(dims(4000, 2000), &resize(Some(640), Some(640), Fit::Inside))
                .unwrap()
                .output,
            dims(640, 320)
        );
    }

    #[test]
    fn cover_crops_center_to_frame() {
        let planned = plan(dims(4000, 2000), &resize(Some(640), Some(640), Fit::Cover)).unwrap();
        assert_eq!(planned.crop, (1000, 0, 2000, 2000));
        assert_eq!(planned.output, dims(640, 640));
    }

    #[test]
    fn cover_on_small_image_keeps_frame_ratio() {
        let planned = plan(dims(300, 200), &resize(Some(640), Some(640), Fit::Cover)).unwrap();
        assert_eq!(planned.crop, (50, 0, 200, 200));
        assert_eq!(planned.output, dims(200, 200));
    }

    #[test]
    fn very_long_image_never_gets_zero_edge() {
        assert!(
            plan(dims(10_000, 3), &resize(Some(16), None, Fit::Inside))
                .unwrap()
                .output
                .height
                >= 1
        );
    }

    #[test]
    fn rejects_empty_or_oversized_image() {
        assert_eq!(
            plan(dims(0, 10), &resize(Some(16), None, Fit::Inside)),
            Err(DomainError::Empty)
        );
        assert_eq!(
            plan(dims(10_000, 10_000), &resize(Some(16), None, Fit::Inside)),
            Err(DomainError::TooLarge(100_000_000))
        );
    }

    #[test]
    fn validates_object_key() {
        assert!(validate_key("product_image/2026/12/123.jpg").is_ok());
        for invalid_key in ["", "/etc/passwd", "a/../b", "a//b", "a/./b", "a\u{0}b"] {
            assert_eq!(
                validate_key(invalid_key),
                Err(DomainError::InvalidKey),
                "{invalid_key:?}"
            );
        }
    }

    #[test]
    fn chooses_format_from_accept_header() {
        assert_eq!(
            choose_format(None, "image/avif,image/webp,*/*", "image/jpeg"),
            (OutputFormat::Webp, true)
        );
        assert_eq!(choose_format(None, "*/*", "image/png"), (OutputFormat::Png, true));
        assert_eq!(choose_format(None, "*/*", "image/webp"), (OutputFormat::Jpeg, true));
        assert_eq!(
            choose_format(Some(OutputFormat::Png), "image/webp", "image/jpeg"),
            (OutputFormat::Png, false)
        );
    }

    #[test]
    fn resizes_only_jpeg_png_and_webp() {
        assert!(ensure_resizable("image/JPEG").is_ok());
        assert!(ensure_resizable("image/avif").is_err());
        assert!(is_image("image/avif"));
        assert!(!is_image("application/pdf"));
    }
}
