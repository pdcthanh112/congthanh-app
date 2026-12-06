import 'package:material_ui/material_ui.dart';

import '../../../constants/theme.dart';
import '../../../models/product.dart';
import '../variants.dart';

class VariantPicker extends StatelessWidget {
  const VariantPicker({
    super.key,
    required this.options,
    required this.variants,
    required this.selection,
    required this.onChanged,
  });

  final List<ProductOption> options;
  final List<ProductVariant> variants;
  final OptionSelection selection;
  final ValueChanged<OptionSelection> onChanged;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final option in options) ...[
          Text(
            selection[option.id] == null ? option.name : '${option.name}: ${selection[option.id]}',
            style: Theme.of(context).textTheme.titleSmall,
          ),
          const SizedBox(height: Spacing.sm),
          Wrap(
            spacing: Spacing.sm,
            runSpacing: Spacing.sm,
            children: [
              for (final value in option.values)
                ChoiceChip(
                  label: Text(
                    value,
                    style: isValueAvailable(variants, selection, option.id, value)
                        ? null
                        : TextStyle(color: muted, decoration: TextDecoration.lineThrough),
                  ),
                  selected: selection[option.id] == value,
                  onSelected: (_) => onChanged(toggleOption(selection, option.id, value)),
                ),
            ],
          ),
          const SizedBox(height: Spacing.md),
        ],
      ],
    );
  }
}
