# ADR 0036: Mỗi service một migration gốc khi chưa có dữ liệu thật

- Trạng thái: Proposed
- Ngày: 2026-11-30

## Bối cảnh

Chưa có môi trường nào giữ dữ liệu thật, nhưng nhiều service đã tích luỹ chuỗi migration nhỏ (thêm cột, đổi khoá chính
`processed_events`, chuyển bảng sang partition, đổi dữ liệu mẫu VN sang US). ADR 0028 và 0030 đã sửa thẳng file gốc
cho từng trường hợp. Đọc schema hiện tại phải ghép nhiều file, và các migration chuyển đổi (đổi tên bảng, chép dữ liệu
sang bảng partition, UPDATE dữ liệu cũ) không còn ý nghĩa với database mới.

## Quyết định

- Mỗi service chỉ giữ một migration tạo schema, viết như thể thiết kế hiện tại có từ đầu: goose `00001_init.sql`,
  Liquibase `changes/0001-*.sql`, Drizzle `0000_init.sql` (sinh lại bằng `drizzle-kit generate` từ `schema.ts`),
  Python `001_init.sql`.
- Dữ liệu tham chiếu nằm trong file đó thì ghi thẳng trạng thái cuối (bảng giá USD, thuế bang Mỹ, phí ship Mỹ).
- File seed riêng (`product-service/changes/0002-seed-data.sql`, `catalog-service/drizzle/0001_seed_*`,
  `0002_seed_currencies.sql`) vẫn tách riêng và chạy sau file schema.
- Áp dụng cho cart, inventory, pricing, shipping, tax, webhook, order, payment, returns, subscription, product,
  catalog, notification, fraud, moderation, recommendation. Đã kiểm bằng cách chạy chuỗi cũ và file mới trên Postgres
  (PGlite) rồi so cột, ràng buộc, index, trigger, hàm, partition và dữ liệu: khớp, chỉ khác thứ tự cột ở `orders`,
  `payments`, `return_requests`, `products`, `product_attribute`.

## Hệ quả

- Database local đã migrate theo chuỗi cũ phải xoá schema của các service trên rồi migrate lại (bảng lịch sử goose,
  Liquibase, Drizzle, `schema_migrations` sẽ không khớp với file mới).
- Cho tới khi có dữ liệu thật, đổi schema thì sửa thẳng file gốc. Khi đã có môi trường giữ dữ liệu, quay lại quy tắc
  thêm migration mới, không sửa file cũ.
