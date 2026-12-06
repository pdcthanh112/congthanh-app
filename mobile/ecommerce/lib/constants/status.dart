/// Trạng thái đơn của order-service (OrderStatus.java); đơn đã CONFIRMED thì không huỷ được nữa.
abstract final class OrderStatus {
  static const pending = 'PENDING';
  static const reserved = 'RESERVED';
  static const confirmed = 'CONFIRMED';
  static const cancelled = 'CANCELLED';

  static const cancellable = {pending, reserved};

  /// Saga đặt hàng dừng ở các trạng thái này; ngoài ra vẫn đang chạy và cần poll tiếp.
  static const finalStatuses = {confirmed, cancelled};
}

/// Kết quả mutation checkout (CheckoutResult.status).
abstract final class CheckoutStatus {
  static const placed = 'PLACED';
  static const pendingReview = 'PENDING_REVIEW';
  static const rejected = 'REJECTED';
}

enum ProductSort { relevance, newest, priceAsc, priceDesc }

extension ProductSortValue on ProductSort {
  /// Giá trị enum ProductSort của supergraph.
  String get graphqlValue => switch (this) {
    ProductSort.relevance => 'RELEVANCE',
    ProductSort.newest => 'NEWEST',
    ProductSort.priceAsc => 'PRICE_ASC',
    ProductSort.priceDesc => 'PRICE_DESC',
  };
}

enum AddressLabel { home, office, other }

extension AddressLabelValue on AddressLabel {
  String get graphqlValue => name.toUpperCase();

  static AddressLabel parse(String value) =>
      AddressLabel.values.firstWhere((l) => l.graphqlValue == value, orElse: () => AddressLabel.other);
}
