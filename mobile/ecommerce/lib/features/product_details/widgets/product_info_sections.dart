import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/product_grid.dart';
import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/product.dart';
import '../../catalog/services/catalog_service.dart';

class ProductInfoSections extends StatefulWidget {
  const ProductInfoSections({super.key, required this.product});

  final ProductDetail product;

  @override
  State<ProductInfoSections> createState() => _ProductInfoSectionsState();
}

class _ProductInfoSectionsState extends State<ProductInfoSections> {
  late final Future<List<ProductCard>> _similar = context
      .read<CatalogService>()
      .similarProducts(widget.product.card.id)
      .catchError((Object e) {
        debugPrint('similar products unavailable: $e');
        return const <ProductCard>[];
      });

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final product = widget.product;
    final description = product.description?.trim() ?? '';
    final specs = <(String, String)>[
      if (product.brandName != null) (l10n.productBrand, product.brandName!),
      (l10n.productSku, product.sku),
      for (final a in product.attributes) (a.name, a.value),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (description.isNotEmpty) ...[
          SectionHeader(title: l10n.productDescription),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Spacing.lg),
            child: Text(description),
          ),
        ],
        SectionHeader(title: l10n.productSpecifications),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: Spacing.lg),
          child: Table(
            columnWidths: const {0: FlexColumnWidth(2), 1: FlexColumnWidth(3)},
            children: [
              for (final (name, value) in specs)
                TableRow(
                  children: [
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: Spacing.xs),
                      child: Text(name, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
                    ),
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: Spacing.xs),
                      child: Text(value),
                    ),
                  ],
                ),
            ],
          ),
        ),
        FutureBuilder(
          future: _similar,
          builder: (context, snapshot) {
            final items = snapshot.data ?? const <ProductCard>[];
            if (items.isEmpty) return const SizedBox.shrink();
            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SectionHeader(title: l10n.productSimilar),
                ProductStrip(products: items),
              ],
            );
          },
        ),
        const SizedBox(height: Spacing.xl),
      ],
    );
  }
}
