import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/product_grid.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/product.dart';
import '../../catalog/services/catalog_service.dart';

class DealOfDay extends StatefulWidget {
  const DealOfDay({super.key});

  @override
  State<DealOfDay> createState() => _DealOfDayState();
}

class _DealOfDayState extends State<DealOfDay> {
  late final Future<List<ProductCard>> _future = context.read<CatalogService>().recommendedForYou().catchError((
    Object e,
  ) {
    debugPrint('recommendations unavailable: $e');
    return const <ProductCard>[];
  });

  @override
  Widget build(BuildContext context) => FutureBuilder(
    future: _future,
    builder: (context, snapshot) {
      final products = snapshot.data ?? const <ProductCard>[];
      if (products.isEmpty) return const SizedBox.shrink();
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SectionHeader(title: AppLocalizations.of(context).homeForYou),
          ProductStrip(products: products),
        ],
      );
    },
  );
}
