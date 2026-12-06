# App mobile storefront (Flutter)

App khách hàng của platform ecommerce. Gọi supergraph GraphQL `storefront` qua gateway (`/graphql`), đăng nhập
Keycloak bằng client public `storefront-mobile` (PKCE, redirect `congthanh://auth`).

## Chạy

```bash
cp env/local.example.json env/local.json
flutter pub get
flutter run --dart-define-from-file=env/local.json
```

- Android emulator không thấy `localhost` của máy: đổi `GATEWAY_URL` và `KEYCLOAK_ISSUER` trong `env/local.json`
  sang `http://10.0.2.2:...`. Keycloak cũng phải nhận issuer đó (hoặc chạy `adb reverse tcp:9080 tcp:9080` và
  `adb reverse tcp:8180 tcp:8180` để giữ `localhost`).
- iOS cần Xcode đầy đủ và CocoaPods.
- Keycloak đang chạy phải có client `storefront-mobile` (đã khai trong `ecommerce-realm.json`; `--import-realm`
  không ghi đè realm có sẵn nên thêm tay trong admin console hoặc tạo lại DB keycloak).

## Kiểm tra

```bash
flutter gen-l10n && flutter analyze && flutter test
```

## Cấu trúc

- `lib/graphql`: client và document GraphQL; `lib/models`: model đọc từ JSON.
- `lib/features/<miền>/{screens,widgets,services}`: màn hình theo miền; `lib/common/widgets`: widget dùng chung.
- `lib/features/auth`: Keycloak PKCE, phiên lưu trong secure storage, tự làm mới token.
- `lib/l10n/*.arb`: chuỗi vi/en (sinh code bằng `flutter gen-l10n`).
- Thanh toán chỉ có PayPal (returnUrl `congthanh://payment-return`); thẻ/ví cần Stripe SDK, chưa làm.
