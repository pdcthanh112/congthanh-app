import 'package:material_ui/material_ui.dart';

import '../../constants/theme.dart';
import '../../models/money.dart';
import '../../utils/format.dart';

class PriceText extends StatelessWidget {
  const PriceText({super.key, required this.price, this.originalPrice, this.discountPercent = 0, this.large = false});

  final Money price;
  final Money? originalPrice;
  final int discountPercent;
  final bool large;

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context).toLanguageTag();
    final scheme = Theme.of(context).colorScheme;
    final original = originalPrice;
    final discounted = discountPercent > 0 && original != null;
    return Wrap(
      spacing: Spacing.sm,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Text(
          formatMoney(price, locale),
          style: TextStyle(fontSize: large ? 22 : 15, fontWeight: FontWeight.w700, color: scheme.primary),
        ),
        if (discounted)
          Text(
            formatMoney(original, locale),
            style: TextStyle(
              fontSize: large ? 14 : 12,
              color: scheme.onSurfaceVariant,
              decoration: TextDecoration.lineThrough,
            ),
          ),
        if (discounted)
          Text(
            '-$discountPercent%',
            style: TextStyle(fontSize: large ? 14 : 12, color: scheme.error, fontWeight: FontWeight.w600),
          ),
      ],
    );
  }
}
