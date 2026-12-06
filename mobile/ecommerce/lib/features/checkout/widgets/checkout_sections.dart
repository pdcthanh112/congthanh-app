import 'package:material_ui/material_ui.dart';

import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/address.dart';
import '../../../models/cart.dart';
import '../../../models/checkout.dart';
import '../../../models/money.dart';
import '../../../utils/format.dart';
import '../../address/screens/address_screen.dart';

/// Địa chỉ giao hàng đang chọn; bấm để chọn địa chỉ khác hoặc thêm mới.
class AddressSection extends StatelessWidget {
  const AddressSection({super.key, required this.address, required this.loading, required this.onChanged});

  final ShippingAddress? address;
  final bool loading;
  final ValueChanged<ShippingAddress> onChanged;

  Future<void> _pick(BuildContext context) async {
    final picked = await Navigator.pushNamed<ShippingAddress>(context, AddressScreen.routeName, arguments: true);
    if (picked != null) onChanged(picked);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final current = address;
    return _SectionCard(
      title: l10n.shippingAddress,
      onTap: loading ? null : () => _pick(context),
      child: switch (current) {
        _ when loading => const LinearProgressIndicator(),
        null => Text(l10n.addressRequired, style: TextStyle(color: Theme.of(context).colorScheme.error)),
        ShippingAddress() => Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('${current.fullName} · ${current.phoneNumber}'),
            const SizedBox(height: Spacing.xs),
            Text(current.oneLine, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
          ],
        ),
      },
    );
  }
}

/// Phương thức thanh toán; app chỉ hỗ trợ PayPal (thẻ/ví cần Stripe SDK).
class PaymentSection extends StatelessWidget {
  const PaymentSection({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return _SectionCard(
      title: l10n.paymentMethod,
      child: Row(
        children: [
          const Icon(Icons.account_balance_wallet_outlined),
          const SizedBox(width: Spacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(l10n.paypal, style: const TextStyle(fontWeight: FontWeight.w600)),
                Text(l10n.paypalHint, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
              ],
            ),
          ),
          Icon(Icons.check_circle, color: Theme.of(context).colorScheme.primary),
        ],
      ),
    );
  }
}

/// Tạm tính, giảm giá và tổng; có báo giá mã giảm giá thì dùng số của báo giá.
class SummarySection extends StatelessWidget {
  const SummarySection({super.key, required this.cart, required this.quote});

  final Cart cart;
  final PromotionQuote? quote;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final subtotal = quote?.subtotal ?? cart.subtotal;
    final discount = quote?.discount;
    final total = quote?.total ?? cart.subtotal;
    return Column(
      children: [
        if (subtotal != null) _MoneyRow(label: l10n.subtotal, money: subtotal),
        if (discount != null && discount.amount > 0) _MoneyRow(label: l10n.discount, money: discount, negative: true),
        const Divider(height: Spacing.xl),
        if (total != null) _MoneyRow(label: l10n.total, money: total, emphasized: true),
      ],
    );
  }
}

class _MoneyRow extends StatelessWidget {
  const _MoneyRow({required this.label, required this.money, this.negative = false, this.emphasized = false});

  final String label;
  final Money money;
  final bool negative;
  final bool emphasized;

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context).toLanguageTag();
    final style = emphasized ? Theme.of(context).textTheme.titleMedium : null;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: Spacing.xs),
      child: Row(
        children: [
          Expanded(child: Text(label, style: style)),
          Text('${negative ? '−' : ''}${formatMoney(money, locale)}', style: style),
        ],
      ),
    );
  }
}

class _SectionCard extends StatelessWidget {
  const _SectionCard({required this.title, required this.child, this.onTap});

  final String title;
  final Widget child;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(title, style: Theme.of(context).textTheme.titleSmall),
      const SizedBox(height: Spacing.sm),
      Material(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.medium),
          side: BorderSide(color: Theme.of(context).colorScheme.outlineVariant),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(AppRadius.medium),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(Spacing.md),
            child: Row(
              children: [
                Expanded(child: child),
                if (onTap != null) const Icon(Icons.chevron_right),
              ],
            ),
          ),
        ),
      ),
    ],
  );
}
