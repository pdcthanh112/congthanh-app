import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_web_auth_2/flutter_web_auth_2.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/bottom_bar.dart';
import '../../../common/widgets/state_views.dart';
import '../../../config/env.dart';
import '../../../constants/limits.dart';
import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/checkout.dart';
import '../../order_details/screens/order_details.dart';
import '../checkout_phase.dart';
import '../services/checkout_service.dart';

/// Theo dõi đơn sau khi bấm đặt: mở PayPal nếu cần, poll tiến trình saga tới trạng thái cuối.
class CheckoutResultScreen extends StatefulWidget {
  const CheckoutResultScreen({super.key, required this.result});

  static const routeName = '/checkout/result';

  final CheckoutResult result;

  @override
  State<CheckoutResultScreen> createState() => _CheckoutResultScreenState();
}

class _CheckoutResultScreenState extends State<CheckoutResultScreen> {
  late CheckoutPhase _phase = phaseOfResult(widget.result);
  late final CheckoutService _service = context.read<CheckoutService>();
  bool _paymentOpened = false;
  bool _disposed = false;

  @override
  void initState() {
    super.initState();
    unawaited(_advance());
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }

  void _set(CheckoutPhase phase) {
    if (!_disposed) setState(() => _phase = phase);
  }

  /// Chạy bước kế theo giai đoạn hiện tại cho tới khi gặp trạng thái cuối hoặc cần khách thao tác.
  Future<void> _advance() async {
    switch (_phase) {
      case PendingReview():
        await _pollReview();
      case AwaitingPayment(:final orderCode, :final url):
        await _openPayment(orderCode, url);
      case Processing(:final orderCode):
        await _pollProgress(orderCode);
      case Rejected() || Confirmed() || Cancelled() || TimedOut():
        return;
    }
  }

  Future<void> _pollReview() async {
    final deadline = DateTime.now().add(checkoutReviewPollTimeout);
    while (!_disposed && DateTime.now().isBefore(deadline)) {
      await Future<void>.delayed(checkoutReviewPollInterval);
      if (_disposed) return;
      try {
        final next = phaseOfResult(await _service.session(widget.result.checkoutSessionId));
        if (next is! PendingReview) {
          _set(next);
          await _advance();
          return;
        }
      } on Object catch (e) {
        // Lỗi tạm thời khi poll: thử lại ở lượt sau, hết hạn thì dừng.
        debugPrint('checkout session poll failed: $e');
      }
    }
    // Duyệt tay có thể lâu: giữ thông báo chờ duyệt, khách quay lại sau.
  }

  Future<void> _openPayment(String orderCode, String url) async {
    try {
      // Cổng thanh toán tự chuyển về returnUrl (congthanh://payment-return) khi khách duyệt hoặc huỷ.
      await FlutterWebAuth2.authenticate(url: url, callbackUrlScheme: Env.callbackScheme);
    } on PlatformException catch (e) {
      // Khách đóng trình duyệt: vẫn poll vì có thể đã duyệt xong trước khi đóng.
      debugPrint('payment browser closed: ${e.code}');
    }
    _paymentOpened = true;
    _set(Processing(orderCode));
    await _pollProgress(orderCode);
  }

  Future<void> _pollProgress(String orderCode) async {
    final deadline = DateTime.now().add(checkoutPollTimeout);
    while (!_disposed && DateTime.now().isBefore(deadline)) {
      try {
        final next = phaseOfProgress(await _service.progress(orderCode), paymentOpened: _paymentOpened);
        if (next is! Processing) {
          _set(next);
          await _advance();
          return;
        }
      } on Object catch (e) {
        debugPrint('checkout progress poll failed: $e');
      }
      await Future<void>.delayed(checkoutPollInterval);
    }
    _set(TimedOut(orderCode));
  }

  void _continuePayment(String orderCode, String url) => unawaited(_openPayment(orderCode, url));

  void _done({String? orderCode}) {
    final navigator = Navigator.of(context);
    if (orderCode == null) {
      context.read<TabSelection>().value = AppTab.home;
      navigator.popUntil((route) => route.isFirst);
      return;
    }
    navigator.pushReplacementNamed(OrderDetailScreen.routeName, arguments: orderCode);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final scheme = Theme.of(context).colorScheme;
    final (icon, color, message, orderCode) = switch (_phase) {
      Rejected(:final reason) => (Icons.block, scheme.error, _join(l10n.checkoutRejected, reason), null),
      PendingReview() => (Icons.hourglass_top, AppColors.warning, l10n.checkoutPendingReview, null),
      AwaitingPayment(:final orderCode) => (Icons.payment, scheme.primary, l10n.checkoutPaymentPending, orderCode),
      Processing(:final orderCode) => (Icons.sync, scheme.primary, l10n.checkoutProcessing, orderCode),
      Confirmed(:final orderCode) => (Icons.check_circle, AppColors.success, l10n.checkoutSuccess, orderCode),
      Cancelled(:final orderCode, :final reason) => (
        Icons.cancel_outlined,
        scheme.error,
        _join(l10n.checkoutFailed, reason),
        orderCode,
      ),
      TimedOut(:final orderCode) => (Icons.schedule, AppColors.warning, l10n.checkoutProcessing, orderCode),
    };
    final phase = _phase;
    return PopScope(
      canPop: phase is! Processing,
      child: Scaffold(
        appBar: AppBar(automaticallyImplyLeading: false, title: Text(l10n.checkout)),
        body: Column(
          children: [
            if (phase is Processing) const LinearProgressIndicator(),
            Expanded(
              child: MessageView(
                icon: icon,
                iconColor: color,
                message: orderCode == null ? message : '$message\n${l10n.orderTitle(orderCode)}',
              ),
            ),
          ],
        ),
        bottomNavigationBar: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(Spacing.lg),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (phase is AwaitingPayment)
                  FilledButton(
                    onPressed: () => _continuePayment(phase.orderCode, phase.url),
                    child: Text(l10n.continuePayment),
                  ),
                if (orderCode != null && phase is! Processing) ...[
                  const SizedBox(height: Spacing.sm),
                  OutlinedButton(
                    onPressed: () => _done(orderCode: orderCode),
                    child: Text(l10n.viewOrder),
                  ),
                ],
                const SizedBox(height: Spacing.sm),
                TextButton(onPressed: phase is Processing ? null : _done, child: Text(l10n.continueShopping)),
              ],
            ),
          ),
        ),
      ),
    );
  }

  static String _join(String title, String? reason) => reason == null || reason.isEmpty ? title : '$title\n$reason';
}
