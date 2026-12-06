import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/async_view.dart';
import '../../../common/widgets/state_views.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/product.dart';
import '../../catalog/services/catalog_service.dart';
import '../widgets/product_detail_view.dart';

class ProductTarget {
  const ProductTarget({this.id, this.slug}) : assert(id != null || slug != null, 'id or slug is required');

  final String? id;
  final String? slug;
}

class ProductDetailScreen extends StatelessWidget {
  const ProductDetailScreen({super.key, required this.target});

  static const routeName = '/product';

  final ProductTarget target;

  Future<ProductDetail?> _load(CatalogService catalog) async {
    final product = await catalog.product(id: target.id, slug: target.slug);
    if (product != null) {
      unawaited(
        catalog.trackProductView(product.card.id).catchError((Object e) => debugPrint('track view failed: $e')),
      );
    }
    return product;
  }

  @override
  Widget build(BuildContext context) {
    final catalog = context.read<CatalogService>();
    return AsyncView<ProductDetail?>(
      load: () => _load(catalog),
      builder: (context, product, reload) => product == null
          ? Scaffold(
              appBar: AppBar(),
              body: MessageView(
                icon: Icons.inventory_2_outlined,
                message: AppLocalizations.of(context).productNotFound,
              ),
            )
          : ProductDetailView(product: product, onRefresh: reload),
    );
  }
}
