import 'package:material_ui/material_ui.dart';

import '../../constants/theme.dart';
import '../../models/product.dart';
import 'product_card.dart';

const _minTileWidth = 170.0;

const _tileAspectRatio = 0.62;

class SliverProductGrid extends StatelessWidget {
  const SliverProductGrid({super.key, required this.products, this.trailingOf});

  final List<ProductCard> products;
  final Widget Function(ProductCard product)? trailingOf;

  @override
  Widget build(BuildContext context) => SliverPadding(
    padding: const EdgeInsets.symmetric(horizontal: Spacing.lg),
    sliver: SliverGrid.builder(
      gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
        maxCrossAxisExtent: _minTileWidth * 1.4,
        childAspectRatio: _tileAspectRatio,
        mainAxisSpacing: Spacing.md,
        crossAxisSpacing: Spacing.md,
      ),
      itemCount: products.length,
      itemBuilder: (_, i) => ProductCardTile(product: products[i], trailing: trailingOf?.call(products[i])),
    ),
  );
}

class ProductStrip extends StatelessWidget {
  const ProductStrip({super.key, required this.products});

  final List<ProductCard> products;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: _minTileWidth / _tileAspectRatio,
    child: ListView.separated(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: Spacing.lg),
      itemCount: products.length,
      separatorBuilder: (_, _) => const SizedBox(width: Spacing.md),
      itemBuilder: (_, i) => SizedBox(
        width: _minTileWidth,
        child: ProductCardTile(product: products[i]),
      ),
    ),
  );
}

class SectionHeader extends StatelessWidget {
  const SectionHeader({super.key, required this.title, this.actionLabel, this.onAction});

  final String title;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(Spacing.lg, Spacing.xl, Spacing.sm, Spacing.sm),
    child: Row(
      children: [
        Expanded(child: Text(title, style: Theme.of(context).textTheme.titleMedium)),
        if (actionLabel != null) TextButton(onPressed: onAction, child: Text(actionLabel!)),
      ],
    ),
  );
}
