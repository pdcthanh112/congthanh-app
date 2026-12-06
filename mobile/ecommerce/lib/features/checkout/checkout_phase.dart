import '../../constants/status.dart';
import '../../models/checkout.dart';

/// Giai đoạn đặt hàng mà màn hình kết quả hiển thị.
sealed class CheckoutPhase {
  const CheckoutPhase();
}

class Rejected extends CheckoutPhase {
  const Rejected(this.reason);
  final String? reason;
}

/// Fraud giữ lại chờ duyệt tay; chưa có orderCode.
class PendingReview extends CheckoutPhase {
  const PendingReview();
}

/// Cần mở cổng thanh toán (PayPal) cho khách duyệt.
class AwaitingPayment extends CheckoutPhase {
  const AwaitingPayment(this.orderCode, this.url);
  final String orderCode;
  final String url;
}

/// Saga đang chạy (giữ hàng, thu tiền).
class Processing extends CheckoutPhase {
  const Processing(this.orderCode);
  final String orderCode;
}

class Confirmed extends CheckoutPhase {
  const Confirmed(this.orderCode);
  final String orderCode;
}

class Cancelled extends CheckoutPhase {
  const Cancelled(this.orderCode, this.reason);
  final String orderCode;
  final String? reason;
}

/// Hết thời gian chờ trong màn hình; khách xem tiếp ở trang đơn hàng (nếu đã có mã đơn).
class TimedOut extends CheckoutPhase {
  const TimedOut(this.orderCode);
  final String? orderCode;
}

/// Giai đoạn ngay sau mutation checkout hoặc sau mỗi lần poll checkoutSession.
CheckoutPhase phaseOfResult(CheckoutResult result) {
  if (result.status == CheckoutStatus.rejected) return Rejected(result.failureReason);
  final orderCode = result.orderCode;
  if (result.status == CheckoutStatus.pendingReview || orderCode == null) return const PendingReview();
  final url = result.checkoutUrl;
  if (url != null && url.isNotEmpty) return AwaitingPayment(orderCode, url);
  return Processing(orderCode);
}

/// Giai đoạn theo checkoutProgress; [paymentOpened] để không mở lại cổng thanh toán khách vừa duyệt xong.
CheckoutPhase phaseOfProgress(CheckoutProgress progress, {required bool paymentOpened}) {
  if (progress.orderStatus == OrderStatus.confirmed) return Confirmed(progress.orderCode);
  if (progress.orderStatus == OrderStatus.cancelled) return Cancelled(progress.orderCode, progress.failureReason);
  final url = progress.paymentRedirectUrl;
  if (!paymentOpened && url != null && url.isNotEmpty) return AwaitingPayment(progress.orderCode, url);
  return Processing(progress.orderCode);
}
