import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/app_image.dart';
import '../../../common/widgets/quantity_stepper.dart';
import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/cart.dart';
import '../../../providers/cart_provider.dart';
import '../../../utils/errors.dart';
import '../../../utils/format.dart';
import '../../../utils/labels.dart';
import '../../product_details/screens/product_details_screen.dart';

const _thumbnailSize = 84.0;

/// Một dòng giỏ hàng: ảnh, tên, đơn giá, cảnh báo, đổi số lượng, xoá.
class CartProduct extends StatefulWidget {
  const CartProduct({super.key, required this.line});

  final CartLine line;

  @override
  State<CartProduct> createState() => _CartProductState();
}

class _CartProductState extends State<CartProduct> {
  bool _busy = false;

  Future<void> _run(Future<void> Function(CartProvider cart) action) async {
    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final cart = context.read<CartProvider>();
    setState(() => _busy = true);
    try {
      await action(cart);
    } on Object catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(errorMessage(e, l10n))));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final locale = Localizations.localeOf(context).toLanguageTag();
    final scheme = Theme.of(context).colorScheme;
    final line = widget.line;
    final product = line.product;
    final issue = line.issue;
    return Padding(
      padding: const EdgeInsets.all(Spacing.lg),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          InkWell(
            onTap: product == null
                ? null
                : () => Navigator.pushNamed(
                    context,
                    ProductDetailScreen.routeName,
                    arguments: ProductTarget(id: product.id, slug: product.slug),
                  ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(AppRadius.small),
              child: SizedBox.square(
                dimension: _thumbnailSize,
                child: AppImage(url: product?.thumbnail, semanticLabel: product?.name),
              ),
            ),
          ),
          const SizedBox(width: Spacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(product?.name ?? l10n.issueUnavailable, maxLines: 2, overflow: TextOverflow.ellipsis),
                if (line.unitPrice != null) ...[
                  const SizedBox(height: Spacing.xs),
                  Text(formatMoney(line.unitPrice!, locale), style: TextStyle(color: scheme.onSurfaceVariant)),
                ],
                if (issue != null) ...[
                  const SizedBox(height: Spacing.xs),
                  Text(l10n.cartIssueLabel(issue), style: TextStyle(color: scheme.error)),
                ],
                Row(
                  children: [
                    QuantityStepper(
                      quantity: line.quantity,
                      enabled: !_busy && line.purchasable,
                      onChanged: (q) => _run((cart) => cart.update(line.id, q)),
                    ),
                    const Spacer(),
                    IconButton(
                      tooltip: l10n.cartRemove,
                      onPressed: _busy ? null : () => _run((cart) => cart.remove(line.id)),
                      icon: const Icon(Icons.delete_outline),
                    ),
                  ],
                ),
                if (line.lineTotal != null)
                  Text(formatMoney(line.lineTotal!, locale), style: const TextStyle(fontWeight: FontWeight.w600)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
