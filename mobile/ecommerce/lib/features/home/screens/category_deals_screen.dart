import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/async_view.dart';
import '../../../common/widgets/paged_products.dart';
import '../../../common/widgets/state_views.dart';
import '../../../constants/status.dart';
import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/catalog.dart';
import '../../../utils/labels.dart';
import '../../catalog/services/catalog_service.dart';

/// Trang danh mục: danh mục con và sản phẩm thuộc danh mục (kể cả con) qua search-service.
class CategoryDealsScreen extends StatelessWidget {
  const CategoryDealsScreen({super.key, required this.idOrSlug});

  static const routeName = '/category';

  /// Id Snowflake (từ danh sách danh mục) hoặc slug (từ link banner).
  final String idOrSlug;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return AsyncView<Category?>(
      load: () => context.read<CatalogService>().category(idOrSlug),
      builder: (context, category, _) => category == null
          ? Scaffold(
              appBar: AppBar(),
              body: MessageView(icon: Icons.category_outlined, message: l10n.categoryNotFound),
            )
          : _CategoryProducts(category: category),
    );
  }
}

class _CategoryProducts extends StatefulWidget {
  const _CategoryProducts({required this.category});

  final Category category;

  @override
  State<_CategoryProducts> createState() => _CategoryProductsState();
}

class _CategoryProductsState extends State<_CategoryProducts> {
  ProductSort _sort = ProductSort.newest;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final catalog = context.read<CatalogService>();
    final category = widget.category;
    return Scaffold(
      appBar: AppBar(
        title: Text(category.name),
        actions: [
          SortMenu(
            value: _sort,
            values: ProductSort.values,
            labelOf: l10n.sortLabel,
            onChanged: (sort) => setState(() => _sort = sort),
          ),
        ],
      ),
      body: PagedProducts(
        key: ValueKey(_sort),
        fetch: (page) => catalog.search(categoryId: category.id, sort: _sort, page: page),
        emptyMessage: l10n.categoryEmpty,
        header: [
          if (category.children.isNotEmpty)
            SliverToBoxAdapter(
              child: SizedBox(
                height: 56,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: Spacing.lg, vertical: Spacing.sm),
                  itemCount: category.children.length,
                  separatorBuilder: (_, _) => const SizedBox(width: Spacing.sm),
                  itemBuilder: (context, i) {
                    final child = category.children[i];
                    return ActionChip(
                      label: Text(child.name),
                      onPressed: () => Navigator.pushNamed(context, CategoryDealsScreen.routeName, arguments: child.id),
                    );
                  },
                ),
              ),
            ),
          const SliverToBoxAdapter(child: SizedBox(height: Spacing.sm)),
        ],
      ),
    );
  }
}
