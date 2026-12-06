import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/app_image.dart';
import '../../../common/widgets/async_view.dart';
import '../../../constants/status.dart';
import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/money.dart';
import '../../../models/order.dart';
import '../../../utils/errors.dart';
import '../../../utils/format.dart';
import '../../../utils/labels.dart';
import '../services/order_services.dart';
import '../widgets/order_status_chip.dart';

const _thumbnailSize = 56.0;

class OrderDetailScreen extends StatelessWidget {
  const OrderDetailScreen({super.key, required this.orderCode});

  static const routeName = '/order';

  final String orderCode;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(AppLocalizations.of(context).orderTitle(orderCode))),
    body: AsyncView<Order>(
      load: () => context.read<OrderService>().order(orderCode),
      builder: (context, order, reload) => RefreshIndicator(
        onRefresh: reload,
        child: _OrderBody(order: order, onChanged: reload),
      ),
    ),
  );
}

class _OrderBody extends StatefulWidget {
  const _OrderBody({required this.order, required this.onChanged});

  final Order order;
  final Future<void> Function() onChanged;

  @override
  State<_OrderBody> createState() => _OrderBodyState();
}

class _OrderBodyState extends State<_OrderBody> {
  bool _cancelling = false;

  Future<void> _cancel() async {
    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final service = context.read<OrderService>();
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        content: Text(l10n.orderCancelConfirm),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: Text(l10n.cancel)),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: Text(l10n.orderCancel)),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    setState(() => _cancelling = true);
    try {
      await service.cancel(widget.order.orderCode);
      messenger.showSnackBar(SnackBar(content: Text(l10n.orderCancelled)));
      await widget.onChanged();
    } on Object catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(errorMessage(e, l10n))));
    } finally {
      if (mounted) setState(() => _cancelling = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final locale = Localizations.localeOf(context).toLanguageTag();
    final muted = TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant);
    final order = widget.order;
    final address = order.shippingAddress;
    return ListView(
      padding: const EdgeInsets.all(Spacing.lg),
      children: [
        Row(
          children: [
            Expanded(child: Text(l10n.orderPlacedAt(formatDateTime(order.placedAt, locale)), style: muted)),
            OrderStatusChip(status: order.status, label: l10n.orderStatusLabel(order.status)),
          ],
        ),
        if (order.cancelReason != null) ...[
          const SizedBox(height: Spacing.sm),
          Text(
            l10n.orderCancelReason(order.cancelReason!),
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        ],
        const SizedBox(height: Spacing.lg),
        for (final line in order.lines)
          Padding(
            padding: const EdgeInsets.only(bottom: Spacing.md),
            child: Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(AppRadius.small),
                  child: SizedBox.square(
                    dimension: _thumbnailSize,
                    child: AppImage(url: line.product?.thumbnail),
                  ),
                ),
                const SizedBox(width: Spacing.md),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(line.name, maxLines: 2, overflow: TextOverflow.ellipsis),
                      Text('${line.quantity} × ${formatMoney(line.unitPrice, locale)}', style: muted),
                    ],
                  ),
                ),
                Text(formatMoney(line.total, locale)),
              ],
            ),
          ),
        const Divider(height: Spacing.xl),
        _amount(l10n.subtotal, order.subtotal, locale),
        if (order.discount.amount > 0) _amount(l10n.discount, order.discount, locale, negative: true),
        _amount(l10n.total, order.total, locale, emphasized: true),
        const Divider(height: Spacing.xl),
        if (address != null) ...[
          Text(l10n.orderShipTo, style: Theme.of(context).textTheme.titleSmall),
          const SizedBox(height: Spacing.xs),
          Text('${address.fullName} · ${address.phone}'),
          Text(address.lines, style: muted),
          const SizedBox(height: Spacing.md),
        ],
        if (order.paymentMethod != null) Text(l10n.orderPayment(order.paymentMethod!), style: muted),
        if (order.promotionCode != null) Text(l10n.orderPromotion(order.promotionCode!), style: muted),
        if (order.note != null) Text(l10n.orderNote(order.note!), style: muted),
        if (OrderStatus.cancellable.contains(order.status)) ...[
          const SizedBox(height: Spacing.xl),
          OutlinedButton(
            onPressed: _cancelling ? null : _cancel,
            style: OutlinedButton.styleFrom(foregroundColor: Theme.of(context).colorScheme.error),
            child: Text(l10n.orderCancel),
          ),
        ],
      ],
    );
  }

  Widget _amount(String label, Money money, String locale, {bool negative = false, bool emphasized = false}) {
    final style = emphasized ? Theme.of(context).textTheme.titleMedium : null;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        children: [
          Expanded(child: Text(label, style: style)),
          Text('${negative ? '−' : ''}${formatMoney(money, locale)}', style: style),
        ],
      ),
    );
  }
}
