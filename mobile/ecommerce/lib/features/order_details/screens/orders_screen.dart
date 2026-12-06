import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/async_view.dart';
import '../../../common/widgets/state_views.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/order.dart';
import '../../../utils/format.dart';
import '../../../utils/labels.dart';
import '../services/order_services.dart';
import '../widgets/order_status_chip.dart';
import 'order_details.dart';

class OrdersScreen extends StatelessWidget {
  const OrdersScreen({super.key});

  static const routeName = '/orders';

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final locale = Localizations.localeOf(context).toLanguageTag();
    return Scaffold(
      appBar: AppBar(title: Text(l10n.myOrders)),
      body: AsyncView<List<OrderSummary>>(
        load: context.read<OrderService>().myOrders,
        builder: (context, orders, reload) => orders.isEmpty
            ? MessageView(icon: Icons.receipt_long_outlined, message: l10n.ordersEmpty)
            : RefreshIndicator(
                onRefresh: reload,
                child: ListView.separated(
                  itemCount: orders.length,
                  separatorBuilder: (_, _) => const Divider(),
                  itemBuilder: (context, i) {
                    final order = orders[i];
                    return ListTile(
                      title: Text(l10n.orderTitle(order.orderCode)),
                      subtitle: Text(
                        '${formatDateTime(order.placedAt, locale)} · ${l10n.orderItems(order.itemCount)}\n'
                        '${formatMoney(order.total, locale)}',
                      ),
                      isThreeLine: true,
                      trailing: OrderStatusChip(status: order.status, label: l10n.orderStatusLabel(order.status)),
                      onTap: () async {
                        await Navigator.pushNamed(context, OrderDetailScreen.routeName, arguments: order.orderCode);
                        // Đơn có thể vừa bị huỷ ở trang chi tiết.
                        await reload();
                      },
                    );
                  },
                ),
              ),
      ),
    );
  }
}
