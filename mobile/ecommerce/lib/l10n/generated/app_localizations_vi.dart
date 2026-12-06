// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Vietnamese (`vi`).
class AppLocalizationsVi extends AppLocalizations {
  AppLocalizationsVi([String locale = 'vi']) : super(locale);

  @override
  String get appName => 'CongThanh';

  @override
  String get retry => 'Thử lại';

  @override
  String get errorGeneric => 'Có lỗi xảy ra, vui lòng thử lại';

  @override
  String get errorNetwork => 'Không kết nối được máy chủ';

  @override
  String get errorUnavailable => 'Dịch vụ đang tạm gián đoạn, vui lòng thử lại sau';

  @override
  String get errorPriceChanged => 'Giá đã thay đổi, hãy xem lại giỏ hàng';

  @override
  String get seeAll => 'Xem tất cả';

  @override
  String get save => 'Lưu';

  @override
  String get cancel => 'Huỷ';

  @override
  String get delete => 'Xoá';

  @override
  String get edit => 'Sửa';

  @override
  String get signIn => 'Đăng nhập';

  @override
  String get signInHint => 'Đăng nhập để xem giỏ hàng, đơn hàng và danh sách yêu thích.';

  @override
  String get tabHome => 'Trang chủ';

  @override
  String get tabSearch => 'Tìm kiếm';

  @override
  String get tabCart => 'Giỏ hàng';

  @override
  String get tabAccount => 'Tài khoản';

  @override
  String get homeCategories => 'Danh mục';

  @override
  String get homeTrending => 'Đang được quan tâm';

  @override
  String get homeForYou => 'Gợi ý cho bạn';

  @override
  String get searchPlaceholder => 'Tìm sản phẩm, thương hiệu…';

  @override
  String get searchTrending => 'Tìm nhiều';

  @override
  String get searchRecent => 'Tìm gần đây';

  @override
  String searchNoResults(String keyword) {
    return 'Không tìm thấy sản phẩm cho \"$keyword\"';
  }

  @override
  String searchResults(int count) {
    return '$count sản phẩm';
  }

  @override
  String get sortRelevance => 'Liên quan';

  @override
  String get sortNewest => 'Mới nhất';

  @override
  String get sortPriceAsc => 'Giá tăng dần';

  @override
  String get sortPriceDesc => 'Giá giảm dần';

  @override
  String get categoryEmpty => 'Danh mục này chưa có sản phẩm';

  @override
  String get categoryNotFound => 'Không tìm thấy danh mục';

  @override
  String get productNotFound => 'Không tìm thấy sản phẩm';

  @override
  String get addToCart => 'Thêm vào giỏ';

  @override
  String get addedToCart => 'Đã thêm vào giỏ hàng';

  @override
  String chooseOptions(String options) {
    return 'Chọn $options';
  }

  @override
  String get outOfStock => 'Hết hàng';

  @override
  String inStock(int count) {
    return 'Còn $count sản phẩm';
  }

  @override
  String lowStock(int count) {
    return 'Sắp hết, còn $count';
  }

  @override
  String get productDescription => 'Mô tả';

  @override
  String get productSpecifications => 'Thông số';

  @override
  String get productSimilar => 'Sản phẩm tương tự';

  @override
  String get productBrand => 'Thương hiệu';

  @override
  String get productSku => 'Mã';

  @override
  String get wishlistAdd => 'Thêm vào yêu thích';

  @override
  String get wishlistRemove => 'Bỏ khỏi yêu thích';

  @override
  String get cartEmpty => 'Giỏ hàng trống';

  @override
  String get goShopping => 'Mua sắm ngay';

  @override
  String get subtotal => 'Tạm tính';

  @override
  String get discount => 'Giảm giá';

  @override
  String get total => 'Tổng cộng';

  @override
  String get checkout => 'Đặt hàng';

  @override
  String get cartNotReady => 'Có sản phẩm không mua được, hãy sửa trước khi đặt hàng';

  @override
  String get cartRemove => 'Xoá khỏi giỏ';

  @override
  String get decrease => 'Giảm số lượng';

  @override
  String get increase => 'Tăng số lượng';

  @override
  String get issueInsufficientStock => 'Không đủ hàng';

  @override
  String get issueOutOfStock => 'Hết hàng';

  @override
  String get issueUnavailable => 'Ngừng bán';

  @override
  String get shippingAddress => 'Địa chỉ giao hàng';

  @override
  String get paymentMethod => 'Thanh toán';

  @override
  String get paypal => 'PayPal';

  @override
  String get paypalHint => 'Bạn sẽ được chuyển sang PayPal để duyệt thanh toán.';

  @override
  String get promotion => 'Mã giảm giá';

  @override
  String get promotionPlaceholder => 'Nhập mã';

  @override
  String get apply => 'Áp dụng';

  @override
  String get promotionInvalid => 'Mã không dùng được';

  @override
  String get note => 'Ghi chú';

  @override
  String get notePlaceholder => 'Ghi chú cho người bán (không bắt buộc)';

  @override
  String get placeOrder => 'Đặt hàng';

  @override
  String get addressRequired => 'Hãy chọn địa chỉ giao hàng';

  @override
  String get checkoutRejected => 'Đơn hàng bị từ chối';

  @override
  String get checkoutPendingReview => 'Đơn hàng đang chờ duyệt, chúng tôi sẽ báo khi có kết quả.';

  @override
  String get checkoutProcessing => 'Đang xử lý đơn hàng…';

  @override
  String get checkoutPaymentPending => 'Đơn hàng đang chờ thanh toán';

  @override
  String get continuePayment => 'Tiếp tục thanh toán';

  @override
  String get checkoutFailed => 'Đặt hàng không thành công';

  @override
  String get checkoutSuccess => 'Đặt hàng thành công';

  @override
  String get viewOrder => 'Xem đơn hàng';

  @override
  String get continueShopping => 'Tiếp tục mua sắm';

  @override
  String get myOrders => 'Đơn hàng của tôi';

  @override
  String get addressBook => 'Sổ địa chỉ';

  @override
  String get wishlist => 'Yêu thích';

  @override
  String get wishlistEmpty => 'Chưa có sản phẩm yêu thích';

  @override
  String get signOut => 'Đăng xuất';

  @override
  String get signOutConfirm => 'Đăng xuất khỏi thiết bị này?';

  @override
  String orderTitle(String code) {
    return 'Đơn hàng $code';
  }

  @override
  String get ordersEmpty => 'Bạn chưa có đơn hàng nào';

  @override
  String orderItems(int count) {
    return '$count sản phẩm';
  }

  @override
  String orderPlacedAt(String date) {
    return 'Đặt lúc $date';
  }

  @override
  String get orderShipTo => 'Giao đến';

  @override
  String orderPayment(String method) {
    return 'Thanh toán: $method';
  }

  @override
  String orderPromotion(String code) {
    return 'Mã giảm giá: $code';
  }

  @override
  String orderNote(String note) {
    return 'Ghi chú: $note';
  }

  @override
  String get orderCancel => 'Huỷ đơn';

  @override
  String get orderCancelConfirm => 'Huỷ đơn hàng này?';

  @override
  String get orderCancelled => 'Đã huỷ đơn';

  @override
  String orderCancelReason(String reason) {
    return 'Lý do huỷ: $reason';
  }

  @override
  String get orderStatusPending => 'Đang xử lý';

  @override
  String get orderStatusReserved => 'Đã giữ hàng';

  @override
  String get orderStatusConfirmed => 'Đã xác nhận';

  @override
  String get orderStatusCancelled => 'Đã huỷ';

  @override
  String get addressEmpty => 'Chưa có địa chỉ nào';

  @override
  String get addressAdd => 'Thêm địa chỉ';

  @override
  String get addressEdit => 'Sửa địa chỉ';

  @override
  String get addressDefault => 'Mặc định';

  @override
  String get addressSetDefault => 'Đặt làm mặc định';

  @override
  String get addressDeleteConfirm => 'Xoá địa chỉ này?';

  @override
  String get addressFullName => 'Họ và tên';

  @override
  String get addressPhone => 'Số điện thoại';

  @override
  String get addressLine => 'Địa chỉ';

  @override
  String get addressPostalCode => 'Mã bưu chính';

  @override
  String get addressCountry => 'Mã quốc gia (ISO, ví dụ VN)';

  @override
  String get addressMakeDefault => 'Đặt làm địa chỉ mặc định';

  @override
  String fieldRequired(String field) {
    return 'Vui lòng nhập $field';
  }

  @override
  String get countryInvalid => 'Mã quốc gia gồm 2 chữ cái';

  @override
  String get labelHome => 'Nhà riêng';

  @override
  String get labelOffice => 'Văn phòng';

  @override
  String get labelOther => 'Khác';
}
