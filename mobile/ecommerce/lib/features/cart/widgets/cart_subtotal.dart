import 'package:material_ui/material_ui.dart';

import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/cart.dart';
import '../../../utils/format.dart';
import '../../checkout/screens/checkout_screen.dart';

/// Thanh dưới giỏ hàng: tạm tính và nút đặt hàng; giỏ có dòng lỗi thì chặn đặt hàng và nói lý do.
class CartSubtotal extends StatelessWidget {
  const CartSubtotal({super.key, required this.cart});

  final Cart cart;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final locale = Localizations.localeOf(context).toLanguageTag();
    final subtotal = cart.subtotal;
    return SafeArea(
      child: Container(
        padding: const EdgeInsets.all(Spacing.lg),
        decoration: BoxDecoration(
          border: Border(top: BorderSide(color: Theme.of(context).dividerColor)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              children: [
                Expanded(child: Text(l10n.subtotal)),
                if (subtotal != null)
                  Text(formatMoney(subtotal, locale), style: Theme.of(context).textTheme.titleMedium),
              ],
            ),
            if (!cart.checkoutReady) ...[
              const SizedBox(height: Spacing.sm),
              Text(l10n.cartNotReady, style: TextStyle(color: Theme.of(context).colorScheme.error)),
            ],
            const SizedBox(height: Spacing.md),
            FilledButton(
              onPressed: cart.checkoutReady ? () => Navigator.pushNamed(context, CheckoutScreen.routeName) : null,
              child: Text(l10n.checkout),
            ),
          ],
        ),
      ),
    );
  }
}
