# image-service (Rust)

Trả ảnh từ object storage và thu nhỏ ngay lúc đọc. Chỉ lưu ảnh gốc, không sinh sẵn bản thu nhỏ.
Thiết kế: [ADR 0038](../../docs/adr/0038-image-service-rust.md).

```
GET /api/ecommerce/images/{object_key}                  → ảnh gốc, nguyên byte
GET /api/ecommerce/images/{object_key}?width=640        → rộng 640, giữ tỉ lệ (không phóng to)
GET /api/ecommerce/images/{object_key}?width=256&height=256&fit=cover   → vuông 256, cắt giữa
    &format=webp|jpeg|png   (mặc định: WebP nếu Accept có image/webp, không thì giữ họ định dạng gốc)
    &quality=1..100         (mặc định 80)
```

`width`, `height` phải thuộc `ALLOWED_SIZES` (mặc định là các cỡ của next/image). Response có `Cache-Control: immutable`,
`ETag`, `Vary: Accept`: production đặt CDN phía trước để mỗi cỡ chỉ được thu nhỏ một lần.

```bash
cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
```

Cấu trúc lục giác: `src/domain` (kiểm tra yêu cầu, tính kích thước, chọn định dạng) → `src/app` (use case
`ServeImage`, port `ObjectStore`, `ImageRenderer`) → `src/adapter` (S3, xử lý ảnh, HTTP).
