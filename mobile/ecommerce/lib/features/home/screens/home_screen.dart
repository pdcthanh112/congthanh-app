import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/async_view.dart';
import '../../../common/widgets/bottom_bar.dart';
import '../../../common/widgets/product_grid.dart';
import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../auth/auth_provider.dart';
import '../../catalog/services/catalog_service.dart';
import '../widgets/carousel_image.dart';
import '../widgets/deal_of_day.dart';
import '../widgets/top_categories.dart';

/// Trang chủ: banner, danh mục gốc, sản phẩm thịnh hành, gợi ý riêng khi đã đăng nhập.
class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  static const routeName = '/home';

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final catalog = context.read<CatalogService>();
    final signedIn = context.select<AuthProvider, bool>((a) => a.isSignedIn);
    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.appName),
        actions: [
          IconButton(
            tooltip: l10n.tabSearch,
            icon: const Icon(Icons.search),
            onPressed: () => context.read<TabSelection>().value = AppTab.search,
          ),
        ],
      ),
      body: AsyncView(
        load: catalog.home,
        builder: (context, home, reload) => RefreshIndicator(
          onRefresh: reload,
          child: CustomScrollView(
            slivers: [
              if (home.banners.isNotEmpty) SliverToBoxAdapter(child: CarouselImage(banners: home.banners)),
              if (home.rootCategories.isNotEmpty) ...[
                SliverToBoxAdapter(child: SectionHeader(title: l10n.homeCategories)),
                SliverToBoxAdapter(child: TopCategories(categories: home.rootCategories)),
              ],
              if (home.trending.isNotEmpty) ...[
                SliverToBoxAdapter(child: SectionHeader(title: l10n.homeTrending)),
                SliverToBoxAdapter(child: ProductStrip(products: home.trending)),
              ],
              // Đổi key theo trạng thái đăng nhập để gợi ý tải lại sau khi đăng nhập/đăng xuất.
              if (signedIn) SliverToBoxAdapter(child: DealOfDay(key: ValueKey(signedIn))),
              const SliverToBoxAdapter(child: SizedBox(height: Spacing.xxl)),
            ],
          ),
        ),
      ),
    );
  }
}
