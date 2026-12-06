import '../../../graphql/client.dart';
import '../../../graphql/documents.dart';
import '../../../models/checkout.dart';
import '../../../models/json.dart';

class CheckoutService {
  CheckoutService(this._client);

  final GraphQLClient _client;

  Future<PromotionQuote> quotePromotion(String code) async =>
      PromotionQuote.fromJson((await _client.request(quotePromotionQuery, {'code': code})).object('quotePromotion'));

  /// Đặt hàng từ giỏ mặc định. Gửi lại cùng [idempotencyKey] không tạo đơn mới.
  Future<CheckoutResult> checkout({
    required String idempotencyKey,
    required String shippingAddressId,
    required String returnUrl,
    String? promotionCode,
    String? note,
  }) async {
    final data = await _client.request(checkoutMutation, {
      'input': {
        'idempotencyKey': idempotencyKey,
        // Thẻ/ví cần ConfirmationToken của Stripe SDK nên app hiện chỉ mở PayPal (chuyển sang cổng rồi quay về).
        'paymentMethod': 'PAYPAL',
        'shippingAddressId': shippingAddressId,
        'promotionCode': promotionCode,
        'note': note,
        'returnUrl': returnUrl,
      },
    });
    return CheckoutResult.fromJson(data.object('checkout'));
  }

  Future<CheckoutResult> session(String id) async =>
      CheckoutResult.fromJson((await _client.request(checkoutSessionQuery, {'id': id})).object('checkoutSession'));

  Future<CheckoutProgress> progress(String orderCode) async => CheckoutProgress.fromJson(
    (await _client.request(checkoutProgressQuery, {'orderCode': orderCode})).object('checkoutProgress'),
  );
}
