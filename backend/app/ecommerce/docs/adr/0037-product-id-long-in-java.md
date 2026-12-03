# 0037. Id product, order, payment là Long trong service sở hữu, chuỗi số ở biên

- Trạng thái: Proposed
- Thay một phần của ADR 0028 (mục "product, order, payment cũng sinh id bằng Snowflake")

## Bối cảnh
ADR 0028 giữ id của product, order, payment kiểu `String` trong domain và entity JPA, map sang cột `BIGINT` bằng
`@JdbcTypeCode(SqlTypes.BIGINT)`, vì JavaScript mất chính xác với số lớn hơn 2^53. Kết quả là trong product-service,
`Product` dùng `String` còn các entity khác (thuộc tính, option, ảnh, nhóm thông số) đã dùng `Long`. Code phải nhớ
id nào là chuỗi id nào là số, và so sánh/sắp xếp id sản phẩm theo chuỗi thay vì theo số.

Lý do 2^53 chỉ đúng ở chỗ id được serialize ra JSON hoặc gửi cho service khác, không đúng bên trong JVM.

## Quyết định
- Trong product-service, id sản phẩm (`id`, `parentId`, `productId`, `variantId`) là `Long` ở domain, port, use case,
  entity JPA và repository. Cột đã là `BIGINT`, nên bỏ `@JdbcTypeCode(SqlTypes.BIGINT)` và không cần migration.
- Biên ngoài vẫn là chuỗi số, không đổi contract:
  - REST: mọi field id (tên `id` hoặc `...Id`, cùng `product`/`attribute` của request cũ) trong DTO, ViewModel và
    request là `String`. Mapper đổi kiểu: ra dùng `String.valueOf`/`IdText.of`, vào dùng `IdText.parse`/`IdText.require`
    (product-service), chuỗi không phải số nguyên dương thì 400. Không dùng `@JsonFormat(shape = STRING)` trên `Long`
    vì quên annotation là JSON ra số mà compiler không báo, và kiểu trên DTO không khớp JSON thật.
  - Áp cho cả id khác trước đây trả số và đã bị JS làm tròn: thuộc tính, nhóm thông số, option, giá trị option, ảnh,
    brand, media. Path variable vẫn là `Long` (chuỗi trong URL, không qua JSON); id không phải số trả 400.
  - `HexagonalArchitecture.idsAreTextIn(...)` (libs/java/testing) chặn field id kiểu `Long`/`long` trong package DTO;
    product, order, payment gọi nó trong `ArchitectureTest`.
  - gRPC và event proto giữ `string` (rule api-contracts, `buf breaking`). Adapter gRPC parse khi nhận, chuỗi không phải
    số coi như không có sản phẩm; mapper event dùng `String.valueOf` khi ghi outbox.
  - Read model Mongo (`ProductDocument`) giữ id `String` để không phải dựng lại dữ liệu đã có; service đổi kiểu khi
    đọc/ghi. Event giá, tồn kho, đánh giá từ service khác vẫn mang `product_id` chuỗi và đi thẳng vào read model.
- order-service và payment-service làm theo cùng cách cho id do chính service sinh:
  - order-service: `Order.id` và mọi `orderId` trong domain, use case, port là `Long`. REST trả `orderId` dạng chuỗi;
    gRPC `PlaceOrder` parse `order_id`, không phải số thì `INVALID_ARGUMENT`. Activity Temporal, input workflow và
    `CheckoutContract` (libs/java/workflow-contracts) vẫn dùng chuỗi vì là contract với checkout-service.
  - payment-service: `Payment.id`, `PaymentRefundEntity.paymentId` và `paymentId` trong event, port, kết quả là `Long`.
    Kết quả activity và signal gửi checkout-service vẫn là chuỗi.
  - Id chép từ service khác giữ `String` vì cột là `VARCHAR`: `orders.payment_id`, `payments.order_id`,
    `payment_refunds.order_id`. `refund_id` do bên gọi đặt nên cũng giữ `String`.

## Hệ quả
- Id sản phẩm, đơn, thanh toán trong JSON không đổi (vẫn chuỗi). Id thuộc tính, nhóm, option, ảnh đổi từ số sang
  chuỗi: đã sửa zod schema trong `libs/ts/clients` (product), storefront-bff, và kiểu ở `frontend/management`
  (catalog). Proto, contract Temporal, schema DB không đổi; không cần reset schema.
- Đơn subscription của checkout-service trước đây dùng `orderId` là UUID (`nameUUIDFromBytes`), không ghi được vào cột
  `orders.id BIGINT`. Đã đổi sang Snowflake từ port `Ids`; session suy ra từ khoá idempotency được lưu ngay khi tạo nên
  gọi lại cùng khoá vẫn dùng đúng id đơn cũ.
- Id sản phẩm trong JVM so sánh và sắp xếp theo số. Phải dùng `equals`/`Objects.equals`, không dùng `==` với `Long`.
- Gọi REST với id sản phẩm không phải số giờ trả 400 thay vì 404.
- `ProductDTO`, `ProductCategoryDTO`, `ProductViewDTO` đổi kiểu field và `serialVersionUID`. Cache `products` trong Redis dùng
  serialize JDK, nên entry cũ sẽ lỗi khi đọc: môi trường đã chạy bản cũ phải xoá các key `products::*` sau khi deploy.
