# 0038. image-service (Rust) thu nhỏ ảnh theo yêu cầu lúc đọc

- Trạng thái: Proposed
- Ngày: 2026-12-03

## Bối cảnh
media-service cấp URL ký sẵn để client tải file thẳng lên S3/MinIO; ảnh được hiển thị nguyên bản (có thể 5-10 MB,
vài nghìn điểm ảnh mỗi cạnh) ở thẻ sản phẩm, danh sách và trang chi tiết: trang chậm, tốn băng thông.

Phương án sinh sẵn một bộ bản thu nhỏ cố định cho mỗi ảnh khi tải lên đã bị bỏ: tốn chỗ lưu cho những cỡ không bao giờ
được dùng, phải thêm event, Kafka, Postgres chỉ để theo dõi việc sinh, và mỗi lần đổi bộ cỡ phải sinh lại toàn bộ.

## Quyết định
### 1. Thu nhỏ khi được yêu cầu
- Chỉ lưu ảnh gốc. image-service là service HTTP chỉ đọc bucket:
  `GET /api/ecommerce/images/{object_key}` trả nguyên ảnh gốc;
  thêm `?width=`, `?height=` (và `fit=inside|cover`, `format=webp|jpeg|png`, `quality=`) thì giải mã, cắt/thu nhỏ rồi trả về.
- Không phóng to; `fit=cover` cắt giữa theo tỉ lệ khung. Không truyền `format` thì trả WebP khi header `Accept` có
  `image/webp`, không thì giữ họ định dạng gốc (PNG giữ PNG, còn lại JPEG), kèm `Vary: Accept`.
- Chỉ phục vụ file `image/*` (PDF, video trong bucket trả 404). AVIF trả nguyên bản, chưa thu nhỏ được (cần dav1d).

### 2. Giới hạn để thu nhỏ lúc đọc không thành điểm yếu
- `width`, `height` phải thuộc `ALLOWED_SIZES` (mặc định bằng cỡ của next/image): CDN cache được, không ai ép server thu nhỏ
  hàng nghìn cỡ khác nhau.
- Response `Cache-Control: public, max-age=31536000, immutable` (khoá object duy nhất theo lần tải lên, không đổi nội
  dung) và `ETag` (ETag gốc + tham số, hỗ trợ `If-None-Match`). Production đặt CDN trước route: mỗi cỡ của mỗi ảnh chỉ
  được thu nhỏ một lần cho tới khi cache hết hạn.
- Giới hạn số ảnh thu nhỏ đồng thời (mặc định bằng số CPU, chạy trên luồng blocking); chờ quá
  `RESIZE_QUEUE_TIMEOUT_MS` thì trả 503 + `Retry-After`. Từ chối file gốc > 50 MB và ảnh > 50 MP (chặn bom giải nén),
  giới hạn bộ nhớ khi giải mã, xoay theo EXIF.

### 3. Vì sao Rust
Việc nặng CPU nằm trên đường request: giải mã, Lanczos3 (`fast_image_resize`, SIMD), mã hoá WebP (libwebp) với độ trễ
ổn định, không GC. Service nhỏ, không có dữ liệu riêng, dễ thay nếu không giữ được Rust.

### 4. Khung và quy ước
- Lục giác như các ngôn ngữ khác: `src/domain` (kiểm tra yêu cầu, kế hoạch cắt/thu nhỏ, chọn định dạng: thuần),
  `src/app` (use case `ServeImage`, port `ObjectStore`, `ImageRenderer`), `src/adapter` (s3, image, http).
- Không có database, Kafka, outbox. Health `/health/live`, `/health/ready` (kiểm bucket). Chart Helm thêm
  `runtime: rust`; route APISIX `images` (rate limit nới cho trang nhiều ảnh); CI `ci-rust.yml` (fmt, clippy, test,
  audit, image ký Cosign). Chưa có `libs/rust`.

## Hệ quả
- Không tốn chỗ lưu thêm; đổi bộ cỡ chỉ cần sửa `ALLOWED_SIZES`.
- Lần đầu mỗi cỡ tốn CPU (vài chục tới vài trăm ms với ảnh lớn); thiếu CDN thì mọi request đều tốn CPU. Cần CDN ở
  production và theo dõi tỉ lệ cache hit.
- Thêm một ngôn ngữ vào repo: cần người đọc được Rust khi review.
- Việc tiếp theo: storefront dùng custom loader của next/image trỏ tới
  `/api/ecommerce/images/{key}?width={width}&quality={quality}` để có `srcset` tự động.
