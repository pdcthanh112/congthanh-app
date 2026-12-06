import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/features/checkout/checkout_phase.dart';
import 'package:mobile/models/checkout.dart';

void main() {
  group('after checkout', () {
    test('rejected keeps the failure reason', () {
      const result = CheckoutResult(checkoutSessionId: 's', status: 'REJECTED', failureReason: 'risk too high');

      expect(phaseOfResult(result), isA<Rejected>().having((p) => p.reason, 'reason', 'risk too high'));
    });

    test('pending review has no order yet', () {
      const result = CheckoutResult(checkoutSessionId: 's', status: 'PENDING_REVIEW');

      expect(phaseOfResult(result), isA<PendingReview>());
    });

    test('placed with a checkout url waits for payment', () {
      const result = CheckoutResult(
        checkoutSessionId: 's',
        orderCode: 'ORD-1',
        status: 'PLACED',
        checkoutUrl: 'https://paypal.example/approve',
      );

      expect(phaseOfResult(result), isA<AwaitingPayment>().having((p) => p.orderCode, 'orderCode', 'ORD-1'));
    });

    test('placed without redirect is processing', () {
      const result = CheckoutResult(checkoutSessionId: 's', orderCode: 'ORD-1', status: 'PLACED');

      expect(phaseOfResult(result), isA<Processing>());
    });
  });

  group('progress', () {
    test('confirmed and cancelled are final', () {
      const confirmed = CheckoutProgress(orderCode: 'ORD-1', orderStatus: 'CONFIRMED');
      const cancelled = CheckoutProgress(
        orderCode: 'ORD-1',
        orderStatus: 'CANCELLED',
        failureReason: 'payment declined',
      );

      expect(phaseOfProgress(confirmed, paymentOpened: true), isA<Confirmed>());
      expect(
        phaseOfProgress(cancelled, paymentOpened: true),
        isA<Cancelled>().having((p) => p.reason, 'reason', 'payment declined'),
      );
    });

    test('does not reopen payment the customer already visited', () {
      const progress = CheckoutProgress(
        orderCode: 'ORD-1',
        orderStatus: 'RESERVED',
        paymentRedirectUrl: 'https://paypal.example/approve',
      );

      expect(phaseOfProgress(progress, paymentOpened: false), isA<AwaitingPayment>());
      expect(phaseOfProgress(progress, paymentOpened: true), isA<Processing>());
    });
  });
}
