# Management (backoffice)

Trang quản trị của CongThanh Shop, Angular 17 (standalone component, không SSR vì mọi trang đều sau đăng nhập).
Gồm ba nhóm màn hình:

- Catalog: sản phẩm (tạo, sửa, mở/ngừng bán, xoá, gán tag, ảnh, biến thể), danh mục (cây, chuyển nhánh, bật/tắt), thương hiệu, tag,
  và quản trị thông số sản phẩm (ADR 0033): thuộc tính, nhóm hiển thị, mẫu theo danh mục, thông số tự do; banner
  trang chủ (ADR 0039).
- Bán hàng: danh sách đơn (lọc theo trạng thái/khách), chi tiết đơn kèm thanh toán, huỷ đơn, tồn kho (nhập/trừ kho kèm
  lý do), mã khuyến mãi (danh sách, tạo, sửa, ngừng), trả hàng (duyệt, nhận hàng, hoàn tiền lại), tranh chấp thanh toán,
  duyệt/khoá gian hàng người bán, sổ cái (cân đối thử, bút toán, duyệt bút toán tay, đề nghị đảo).
- Khách hàng: hàng chờ hỗ trợ (hội thoại), tìm khách theo email/tên (Keycloak qua backoffice-bff), giỏ hàng và đơn của
  khách, gửi thông báo riêng, kiểm duyệt đánh giá, thông báo hàng loạt (ADR 0034).

Ảnh sản phẩm và banner upload thẳng lên object storage bằng URL ký sẵn của media-service, nên bucket phải cho phép CORS từ origin
của backoffice. Tìm khách cần client Keycloak `backoffice-bff` (service account, quyền `view-users`, `query-users`).

## Chạy local

Cần stack local đang chạy (gateway APISIX `localhost:9080`, Keycloak `localhost:8180`) và một tài khoản có role `ADMIN`.

```bash
npm ci
npm start
```

Mở http://localhost:3001 (cổng này khớp redirect URI của client Keycloak `backoffice-web`). App chuyển sang trang đăng
nhập Keycloak (Authorization Code + PKCE). `ng serve` proxy `/api`, `/graphql` và `/admin/graphql` sang gateway
(`proxy.conf.json`) nên gọi API cùng origin. Khi deploy, đặt app sau cùng domain với gateway hoặc bật CORS cho origin của backoffice ở APISIX.

Tài khoản không có role `ADMIN` thấy trang "Không có quyền". Đây chỉ là ẩn giao diện: mỗi service tự kiểm role ở
mọi API ghi.

## Kiểm tra

```bash
npx ng build
npx ng test --watch=false --browsers=ChromeHeadless
```

## Cấu trúc

- `src/app/core`: đăng nhập Keycloak (`auth.service.ts`), interceptor gắn token, guard ADMIN, thông báo lỗi, client
  GraphQL backoffice (`admin-graphql.service.ts`, gọi `/admin/graphql`), định dạng tiền/giờ.
- `src/app/catalog`: gọi API product-service (`catalog-api.service.ts`) và các trang quản trị thông số.
- Mỗi miền một thư mục (`products`, `categories`, `brands`, `tags`, `inventory`, `orders`, `promotions`, `returns`,
  `disputes`, `suppliers`, `ledger`, `banners`, `support`, `customers`, `reviews`, `notifications`). Đọc/ghi qua supergraph
  backoffice khi có, còn lại qua REST của service (product, media, order, payment, promotion, returns, dispute, supplier,
  ledger) dưới `/api/ecommerce`.
