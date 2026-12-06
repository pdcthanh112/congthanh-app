import '../graphql/client.dart';
import 'json.dart';
import 'money.dart';

class PromotionQuote {
  const PromotionQuote({required this.valid, this.reason, required this.subtotal, this.discount, required this.total});

  factory PromotionQuote.fromJson(Json json) => PromotionQuote(
    valid: json.boolean('valid'),
    reason: json.stringOrNull('reason'),
    subtotal: Money.fromJson(json.object('subtotal')),
    discount: Money.fromJsonOrNull(json.objectOrNull('discount')),
    total: Money.fromJson(json.object('total')),
  );

  final bool valid;
  final String? reason;
  final Money subtotal;
  final Money? discount;
  final Money total;
}

class CheckoutResult {
  const CheckoutResult({
    required this.checkoutSessionId,
    this.orderCode,
    required this.status,
    this.failureReason,
    this.checkoutUrl,
  });

  factory CheckoutResult.fromJson(Json json) => CheckoutResult(
    checkoutSessionId: json.string('checkoutSessionId'),
    orderCode: json.stringOrNull('orderCode'),
    status: json.string('status'),
    failureReason: json.stringOrNull('failureReason'),
    checkoutUrl: json.stringOrNull('checkoutUrl'),
  );

  final String checkoutSessionId;

  /// Null khi đơn chờ duyệt (PENDING_REVIEW) hoặc bị từ chối.
  final String? orderCode;
  final String status;
  final String? failureReason;

  /// Có khi phải chuyển khách sang cổng thanh toán (PayPal).
  final String? checkoutUrl;
}

class CheckoutProgress {
  const CheckoutProgress({
    required this.orderCode,
    required this.orderStatus,
    this.failureReason,
    this.paymentRedirectUrl,
  });

  factory CheckoutProgress.fromJson(Json json) => CheckoutProgress(
    orderCode: json.string('orderCode'),
    orderStatus: json.string('orderStatus'),
    failureReason: json.stringOrNull('failureReason'),
    paymentRedirectUrl: json.stringOrNull('paymentRedirectUrl'),
  );

  final String orderCode;
  final String orderStatus;
  final String? failureReason;
  final String? paymentRedirectUrl;
}
