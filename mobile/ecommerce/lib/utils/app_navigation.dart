import 'package:material_ui/material_ui.dart';

import '../features/home/screens/category_deals_screen.dart';
import '../features/product_details/screens/product_details_screen.dart';
import '../features/search/screens/search_screen.dart';
import 'links.dart';

/// Mở đường dẫn storefront (banner) bằng màn hình tương ứng; đường dẫn app không hiểu thì bỏ qua.
void openStorefrontLink(BuildContext context, String? url) {
  final link = AppLink.parse(url);
  switch (link) {
    case CategoryLink(:final idOrSlug):
      Navigator.pushNamed(context, CategoryDealsScreen.routeName, arguments: idOrSlug);
    case ProductLink(:final slug):
      Navigator.pushNamed(context, ProductDetailScreen.routeName, arguments: ProductTarget(slug: slug));
    case SearchLink(:final keyword):
      Navigator.pushNamed(context, SearchScreen.routeName, arguments: keyword);
    case null:
      return;
  }
}
