import 'package:material_ui/material_ui.dart';

import '../../constants/theme.dart';
import '../../features/product_details/screens/product_details_screen.dart';
import '../../models/product.dart';
import 'app_image.dart';
import 'price_text.dart';
import 'stars.dart';

class ProductCardTile extends StatelessWidget {
  const ProductCardTile({super.key, required this.product, this.trailing});

  final ProductCard product;

  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      elevation: 0,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.medium),
        side: BorderSide(color: scheme.outlineVariant),
      ),
      margin: EdgeInsets.zero,
      child: InkWell(
        onTap: () => Navigator.pushNamed(
          context,
          ProductDetailScreen.routeName,
          arguments: ProductTarget(id: product.id, slug: product.slug),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AspectRatio(
              aspectRatio: 1,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  AppImage(url: product.thumbnail, semanticLabel: product.name),
                  if (trailing != null) Positioned(top: 0, right: 0, child: trailing!),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(Spacing.sm),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(product.name, maxLines: 2, overflow: TextOverflow.ellipsis),
                  const SizedBox(height: Spacing.xs),
                  PriceText(
                    price: product.price,
                    originalPrice: product.originalPrice,
                    discountPercent: product.discountPercent,
                  ),
                  const SizedBox(height: Spacing.xs),
                  Stars(average: product.ratingAverage, count: product.ratingCount),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
