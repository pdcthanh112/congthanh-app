import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' show GlobalMaterialLocalizations;
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_vi.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'generated/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale) : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate = _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegates.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates = <LocalizationsDelegate<dynamic>>[
    delegate,
    ...GlobalMaterialLocalizations.delegates,
  ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[Locale('en'), Locale('vi')];

  /// No description provided for @appName.
  ///
  /// In vi, this message translates to:
  /// **'CongThanh'**
  String get appName;

  /// No description provided for @retry.
  ///
  /// In vi, this message translates to:
  /// **'Thử lại'**
  String get retry;

  /// No description provided for @errorGeneric.
  ///
  /// In vi, this message translates to:
  /// **'Có lỗi xảy ra, vui lòng thử lại'**
  String get errorGeneric;

  /// No description provided for @errorNetwork.
  ///
  /// In vi, this message translates to:
  /// **'Không kết nối được máy chủ'**
  String get errorNetwork;

  /// No description provided for @errorUnavailable.
  ///
  /// In vi, this message translates to:
  /// **'Dịch vụ đang tạm gián đoạn, vui lòng thử lại sau'**
  String get errorUnavailable;

  /// No description provided for @errorPriceChanged.
  ///
  /// In vi, this message translates to:
  /// **'Giá đã thay đổi, hãy xem lại giỏ hàng'**
  String get errorPriceChanged;

  /// No description provided for @seeAll.
  ///
  /// In vi, this message translates to:
  /// **'Xem tất cả'**
  String get seeAll;

  /// No description provided for @save.
  ///
  /// In vi, this message translates to:
  /// **'Lưu'**
  String get save;

  /// No description provided for @cancel.
  ///
  /// In vi, this message translates to:
  /// **'Huỷ'**
  String get cancel;

  /// No description provided for @delete.
  ///
  /// In vi, this message translates to:
  /// **'Xoá'**
  String get delete;

  /// No description provided for @edit.
  ///
  /// In vi, this message translates to:
  /// **'Sửa'**
  String get edit;

  /// No description provided for @signIn.
  ///
  /// In vi, this message translates to:
  /// **'Đăng nhập'**
  String get signIn;

  /// No description provided for @signInHint.
  ///
  /// In vi, this message translates to:
  /// **'Đăng nhập để xem giỏ hàng, đơn hàng và danh sách yêu thích.'**
  String get signInHint;

  /// No description provided for @tabHome.
  ///
  /// In vi, this message translates to:
  /// **'Trang chủ'**
  String get tabHome;

  /// No description provided for @tabSearch.
  ///
  /// In vi, this message translates to:
  /// **'Tìm kiếm'**
  String get tabSearch;

  /// No description provided for @tabCart.
  ///
  /// In vi, this message translates to:
  /// **'Giỏ hàng'**
  String get tabCart;

  /// No description provided for @tabAccount.
  ///
  /// In vi, this message translates to:
  /// **'Tài khoản'**
  String get tabAccount;

  /// No description provided for @homeCategories.
  ///
  /// In vi, this message translates to:
  /// **'Danh mục'**
  String get homeCategories;

  /// No description provided for @homeTrending.
  ///
  /// In vi, this message translates to:
  /// **'Đang được quan tâm'**
  String get homeTrending;

  /// No description provided for @homeForYou.
  ///
  /// In vi, this message translates to:
  /// **'Gợi ý cho bạn'**
  String get homeForYou;

  /// No description provided for @searchPlaceholder.
  ///
  /// In vi, this message translates to:
  /// **'Tìm sản phẩm, thương hiệu…'**
  String get searchPlaceholder;

  /// No description provided for @searchTrending.
  ///
  /// In vi, this message translates to:
  /// **'Tìm nhiều'**
  String get searchTrending;

  /// No description provided for @searchRecent.
  ///
  /// In vi, this message translates to:
  /// **'Tìm gần đây'**
  String get searchRecent;

  /// No description provided for @searchNoResults.
  ///
  /// In vi, this message translates to:
  /// **'Không tìm thấy sản phẩm cho \"{keyword}\"'**
  String searchNoResults(String keyword);

  /// No description provided for @searchResults.
  ///
  /// In vi, this message translates to:
  /// **'{count} sản phẩm'**
  String searchResults(int count);

  /// No description provided for @sortRelevance.
  ///
  /// In vi, this message translates to:
  /// **'Liên quan'**
  String get sortRelevance;

  /// No description provided for @sortNewest.
  ///
  /// In vi, this message translates to:
  /// **'Mới nhất'**
  String get sortNewest;

  /// No description provided for @sortPriceAsc.
  ///
  /// In vi, this message translates to:
  /// **'Giá tăng dần'**
  String get sortPriceAsc;

  /// No description provided for @sortPriceDesc.
  ///
  /// In vi, this message translates to:
  /// **'Giá giảm dần'**
  String get sortPriceDesc;

  /// No description provided for @categoryEmpty.
  ///
  /// In vi, this message translates to:
  /// **'Danh mục này chưa có sản phẩm'**
  String get categoryEmpty;

  /// No description provided for @categoryNotFound.
  ///
  /// In vi, this message translates to:
  /// **'Không tìm thấy danh mục'**
  String get categoryNotFound;

  /// No description provided for @productNotFound.
  ///
  /// In vi, this message translates to:
  /// **'Không tìm thấy sản phẩm'**
  String get productNotFound;

  /// No description provided for @addToCart.
  ///
  /// In vi, this message translates to:
  /// **'Thêm vào giỏ'**
  String get addToCart;

  /// No description provided for @addedToCart.
  ///
  /// In vi, this message translates to:
  /// **'Đã thêm vào giỏ hàng'**
  String get addedToCart;

  /// No description provided for @chooseOptions.
  ///
  /// In vi, this message translates to:
  /// **'Chọn {options}'**
  String chooseOptions(String options);

  /// No description provided for @outOfStock.
  ///
  /// In vi, this message translates to:
  /// **'Hết hàng'**
  String get outOfStock;

  /// No description provided for @inStock.
  ///
  /// In vi, this message translates to:
  /// **'Còn {count} sản phẩm'**
  String inStock(int count);

  /// No description provided for @lowStock.
  ///
  /// In vi, this message translates to:
  /// **'Sắp hết, còn {count}'**
  String lowStock(int count);

  /// No description provided for @productDescription.
  ///
  /// In vi, this message translates to:
  /// **'Mô tả'**
  String get productDescription;

  /// No description provided for @productSpecifications.
  ///
  /// In vi, this message translates to:
  /// **'Thông số'**
  String get productSpecifications;

  /// No description provided for @productSimilar.
  ///
  /// In vi, this message translates to:
  /// **'Sản phẩm tương tự'**
  String get productSimilar;

  /// No description provided for @productBrand.
  ///
  /// In vi, this message translates to:
  /// **'Thương hiệu'**
  String get productBrand;

  /// No description provided for @productSku.
  ///
  /// In vi, this message translates to:
  /// **'Mã'**
  String get productSku;

  /// No description provided for @wishlistAdd.
  ///
  /// In vi, this message translates to:
  /// **'Thêm vào yêu thích'**
  String get wishlistAdd;

  /// No description provided for @wishlistRemove.
  ///
  /// In vi, this message translates to:
  /// **'Bỏ khỏi yêu thích'**
  String get wishlistRemove;

  /// No description provided for @cartEmpty.
  ///
  /// In vi, this message translates to:
  /// **'Giỏ hàng trống'**
  String get cartEmpty;

  /// No description provided for @goShopping.
  ///
  /// In vi, this message translates to:
  /// **'Mua sắm ngay'**
  String get goShopping;

  /// No description provided for @subtotal.
  ///
  /// In vi, this message translates to:
  /// **'Tạm tính'**
  String get subtotal;

  /// No description provided for @discount.
  ///
  /// In vi, this message translates to:
  /// **'Giảm giá'**
  String get discount;

  /// No description provided for @total.
  ///
  /// In vi, this message translates to:
  /// **'Tổng cộng'**
  String get total;

  /// No description provided for @checkout.
  ///
  /// In vi, this message translates to:
  /// **'Đặt hàng'**
  String get checkout;

  /// No description provided for @cartNotReady.
  ///
  /// In vi, this message translates to:
  /// **'Có sản phẩm không mua được, hãy sửa trước khi đặt hàng'**
  String get cartNotReady;

  /// No description provided for @cartRemove.
  ///
  /// In vi, this message translates to:
  /// **'Xoá khỏi giỏ'**
  String get cartRemove;

  /// No description provided for @decrease.
  ///
  /// In vi, this message translates to:
  /// **'Giảm số lượng'**
  String get decrease;

  /// No description provided for @increase.
  ///
  /// In vi, this message translates to:
  /// **'Tăng số lượng'**
  String get increase;

  /// No description provided for @issueInsufficientStock.
  ///
  /// In vi, this message translates to:
  /// **'Không đủ hàng'**
  String get issueInsufficientStock;

  /// No description provided for @issueOutOfStock.
  ///
  /// In vi, this message translates to:
  /// **'Hết hàng'**
  String get issueOutOfStock;

  /// No description provided for @issueUnavailable.
  ///
  /// In vi, this message translates to:
  /// **'Ngừng bán'**
  String get issueUnavailable;

  /// No description provided for @shippingAddress.
  ///
  /// In vi, this message translates to:
  /// **'Địa chỉ giao hàng'**
  String get shippingAddress;

  /// No description provided for @paymentMethod.
  ///
  /// In vi, this message translates to:
  /// **'Thanh toán'**
  String get paymentMethod;

  /// No description provided for @paypal.
  ///
  /// In vi, this message translates to:
  /// **'PayPal'**
  String get paypal;

  /// No description provided for @paypalHint.
  ///
  /// In vi, this message translates to:
  /// **'Bạn sẽ được chuyển sang PayPal để duyệt thanh toán.'**
  String get paypalHint;

  /// No description provided for @promotion.
  ///
  /// In vi, this message translates to:
  /// **'Mã giảm giá'**
  String get promotion;

  /// No description provided for @promotionPlaceholder.
  ///
  /// In vi, this message translates to:
  /// **'Nhập mã'**
  String get promotionPlaceholder;

  /// No description provided for @apply.
  ///
  /// In vi, this message translates to:
  /// **'Áp dụng'**
  String get apply;

  /// No description provided for @promotionInvalid.
  ///
  /// In vi, this message translates to:
  /// **'Mã không dùng được'**
  String get promotionInvalid;

  /// No description provided for @note.
  ///
  /// In vi, this message translates to:
  /// **'Ghi chú'**
  String get note;

  /// No description provided for @notePlaceholder.
  ///
  /// In vi, this message translates to:
  /// **'Ghi chú cho người bán (không bắt buộc)'**
  String get notePlaceholder;

  /// No description provided for @placeOrder.
  ///
  /// In vi, this message translates to:
  /// **'Đặt hàng'**
  String get placeOrder;

  /// No description provided for @addressRequired.
  ///
  /// In vi, this message translates to:
  /// **'Hãy chọn địa chỉ giao hàng'**
  String get addressRequired;

  /// No description provided for @checkoutRejected.
  ///
  /// In vi, this message translates to:
  /// **'Đơn hàng bị từ chối'**
  String get checkoutRejected;

  /// No description provided for @checkoutPendingReview.
  ///
  /// In vi, this message translates to:
  /// **'Đơn hàng đang chờ duyệt, chúng tôi sẽ báo khi có kết quả.'**
  String get checkoutPendingReview;

  /// No description provided for @checkoutProcessing.
  ///
  /// In vi, this message translates to:
  /// **'Đang xử lý đơn hàng…'**
  String get checkoutProcessing;

  /// No description provided for @checkoutPaymentPending.
  ///
  /// In vi, this message translates to:
  /// **'Đơn hàng đang chờ thanh toán'**
  String get checkoutPaymentPending;

  /// No description provided for @continuePayment.
  ///
  /// In vi, this message translates to:
  /// **'Tiếp tục thanh toán'**
  String get continuePayment;

  /// No description provided for @checkoutFailed.
  ///
  /// In vi, this message translates to:
  /// **'Đặt hàng không thành công'**
  String get checkoutFailed;

  /// No description provided for @checkoutSuccess.
  ///
  /// In vi, this message translates to:
  /// **'Đặt hàng thành công'**
  String get checkoutSuccess;

  /// No description provided for @viewOrder.
  ///
  /// In vi, this message translates to:
  /// **'Xem đơn hàng'**
  String get viewOrder;

  /// No description provided for @continueShopping.
  ///
  /// In vi, this message translates to:
  /// **'Tiếp tục mua sắm'**
  String get continueShopping;

  /// No description provided for @myOrders.
  ///
  /// In vi, this message translates to:
  /// **'Đơn hàng của tôi'**
  String get myOrders;

  /// No description provided for @addressBook.
  ///
  /// In vi, this message translates to:
  /// **'Sổ địa chỉ'**
  String get addressBook;

  /// No description provided for @wishlist.
  ///
  /// In vi, this message translates to:
  /// **'Yêu thích'**
  String get wishlist;

  /// No description provided for @wishlistEmpty.
  ///
  /// In vi, this message translates to:
  /// **'Chưa có sản phẩm yêu thích'**
  String get wishlistEmpty;

  /// No description provided for @signOut.
  ///
  /// In vi, this message translates to:
  /// **'Đăng xuất'**
  String get signOut;

  /// No description provided for @signOutConfirm.
  ///
  /// In vi, this message translates to:
  /// **'Đăng xuất khỏi thiết bị này?'**
  String get signOutConfirm;

  /// No description provided for @orderTitle.
  ///
  /// In vi, this message translates to:
  /// **'Đơn hàng {code}'**
  String orderTitle(String code);

  /// No description provided for @ordersEmpty.
  ///
  /// In vi, this message translates to:
  /// **'Bạn chưa có đơn hàng nào'**
  String get ordersEmpty;

  /// No description provided for @orderItems.
  ///
  /// In vi, this message translates to:
  /// **'{count} sản phẩm'**
  String orderItems(int count);

  /// No description provided for @orderPlacedAt.
  ///
  /// In vi, this message translates to:
  /// **'Đặt lúc {date}'**
  String orderPlacedAt(String date);

  /// No description provided for @orderShipTo.
  ///
  /// In vi, this message translates to:
  /// **'Giao đến'**
  String get orderShipTo;

  /// No description provided for @orderPayment.
  ///
  /// In vi, this message translates to:
  /// **'Thanh toán: {method}'**
  String orderPayment(String method);

  /// No description provided for @orderPromotion.
  ///
  /// In vi, this message translates to:
  /// **'Mã giảm giá: {code}'**
  String orderPromotion(String code);

  /// No description provided for @orderNote.
  ///
  /// In vi, this message translates to:
  /// **'Ghi chú: {note}'**
  String orderNote(String note);

  /// No description provided for @orderCancel.
  ///
  /// In vi, this message translates to:
  /// **'Huỷ đơn'**
  String get orderCancel;

  /// No description provided for @orderCancelConfirm.
  ///
  /// In vi, this message translates to:
  /// **'Huỷ đơn hàng này?'**
  String get orderCancelConfirm;

  /// No description provided for @orderCancelled.
  ///
  /// In vi, this message translates to:
  /// **'Đã huỷ đơn'**
  String get orderCancelled;

  /// No description provided for @orderCancelReason.
  ///
  /// In vi, this message translates to:
  /// **'Lý do huỷ: {reason}'**
  String orderCancelReason(String reason);

  /// No description provided for @orderStatusPending.
  ///
  /// In vi, this message translates to:
  /// **'Đang xử lý'**
  String get orderStatusPending;

  /// No description provided for @orderStatusReserved.
  ///
  /// In vi, this message translates to:
  /// **'Đã giữ hàng'**
  String get orderStatusReserved;

  /// No description provided for @orderStatusConfirmed.
  ///
  /// In vi, this message translates to:
  /// **'Đã xác nhận'**
  String get orderStatusConfirmed;

  /// No description provided for @orderStatusCancelled.
  ///
  /// In vi, this message translates to:
  /// **'Đã huỷ'**
  String get orderStatusCancelled;

  /// No description provided for @addressEmpty.
  ///
  /// In vi, this message translates to:
  /// **'Chưa có địa chỉ nào'**
  String get addressEmpty;

  /// No description provided for @addressAdd.
  ///
  /// In vi, this message translates to:
  /// **'Thêm địa chỉ'**
  String get addressAdd;

  /// No description provided for @addressEdit.
  ///
  /// In vi, this message translates to:
  /// **'Sửa địa chỉ'**
  String get addressEdit;

  /// No description provided for @addressDefault.
  ///
  /// In vi, this message translates to:
  /// **'Mặc định'**
  String get addressDefault;

  /// No description provided for @addressSetDefault.
  ///
  /// In vi, this message translates to:
  /// **'Đặt làm mặc định'**
  String get addressSetDefault;

  /// No description provided for @addressDeleteConfirm.
  ///
  /// In vi, this message translates to:
  /// **'Xoá địa chỉ này?'**
  String get addressDeleteConfirm;

  /// No description provided for @addressFullName.
  ///
  /// In vi, this message translates to:
  /// **'Họ và tên'**
  String get addressFullName;

  /// No description provided for @addressPhone.
  ///
  /// In vi, this message translates to:
  /// **'Số điện thoại'**
  String get addressPhone;

  /// No description provided for @addressLine.
  ///
  /// In vi, this message translates to:
  /// **'Địa chỉ'**
  String get addressLine;

  /// No description provided for @addressPostalCode.
  ///
  /// In vi, this message translates to:
  /// **'Mã bưu chính'**
  String get addressPostalCode;

  /// No description provided for @addressCountry.
  ///
  /// In vi, this message translates to:
  /// **'Mã quốc gia (ISO, ví dụ VN)'**
  String get addressCountry;

  /// No description provided for @addressMakeDefault.
  ///
  /// In vi, this message translates to:
  /// **'Đặt làm địa chỉ mặc định'**
  String get addressMakeDefault;

  /// No description provided for @fieldRequired.
  ///
  /// In vi, this message translates to:
  /// **'Vui lòng nhập {field}'**
  String fieldRequired(String field);

  /// No description provided for @countryInvalid.
  ///
  /// In vi, this message translates to:
  /// **'Mã quốc gia gồm 2 chữ cái'**
  String get countryInvalid;

  /// No description provided for @labelHome.
  ///
  /// In vi, this message translates to:
  /// **'Nhà riêng'**
  String get labelHome;

  /// No description provided for @labelOffice.
  ///
  /// In vi, this message translates to:
  /// **'Văn phòng'**
  String get labelOffice;

  /// No description provided for @labelOther.
  ///
  /// In vi, this message translates to:
  /// **'Khác'**
  String get labelOther;
}

class _AppLocalizationsDelegate extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) => <String>['en', 'vi'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'vi':
      return AppLocalizationsVi();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
