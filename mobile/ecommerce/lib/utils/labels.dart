import '../constants/status.dart';
import '../l10n/generated/app_localizations.dart';
import '../models/cart.dart';

/// Nhãn hiển thị cho các giá trị enum, gom một chỗ để mọi màn hình dịch giống nhau.
extension EnumLabels on AppLocalizations {
  String sortLabel(ProductSort sort) => switch (sort) {
    ProductSort.relevance => sortRelevance,
    ProductSort.newest => sortNewest,
    ProductSort.priceAsc => sortPriceAsc,
    ProductSort.priceDesc => sortPriceDesc,
  };

  /// Trạng thái lạ (order-service thêm mới) hiện nguyên mã thay vì đoán.
  String orderStatusLabel(String status) => switch (status) {
    OrderStatus.pending => orderStatusPending,
    OrderStatus.reserved => orderStatusReserved,
    OrderStatus.confirmed => orderStatusConfirmed,
    OrderStatus.cancelled => orderStatusCancelled,
    _ => status,
  };

  String addressLabel(AddressLabel label) => switch (label) {
    AddressLabel.home => labelHome,
    AddressLabel.office => labelOffice,
    AddressLabel.other => labelOther,
  };

  String cartIssueLabel(CartLineIssue issue) => switch (issue) {
    CartLineIssue.insufficientStock => issueInsufficientStock,
    CartLineIssue.outOfStock => issueOutOfStock,
    CartLineIssue.unavailable => issueUnavailable,
  };
}
