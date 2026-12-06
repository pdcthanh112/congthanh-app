import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/async_view.dart';
import '../../../common/widgets/product_grid.dart';
import '../../../common/widgets/state_views.dart';
import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/product.dart';
import '../../../utils/errors.dart';
import '../services/wishlist_service.dart';

class WishlistScreen extends StatefulWidget {
  const WishlistScreen({super.key});

  static const routeName = '/wishlist';

  @override
  State<WishlistScreen> createState() => _WishlistScreenState();
}

class _WishlistScreenState extends State<WishlistScreen> {
  final _removed = <String>{};

  Future<void> _remove(ProductCard product) async {
    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    setState(() => _removed.add(product.id));
    try {
      await context.read<WishlistService>().remove(product.id);
    } on Object catch (e) {
      if (mounted) setState(() => _removed.remove(product.id));
      messenger.showSnackBar(SnackBar(content: Text(errorMessage(e, l10n))));
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.wishlist)),
      body: AsyncView<List<ProductCard>>(
        load: context.read<WishlistService>().myWishlist,
        builder: (context, all, reload) {
          final products = all.where((p) => !_removed.contains(p.id)).toList();
          if (products.isEmpty) return MessageView(icon: Icons.favorite_border, message: l10n.wishlistEmpty);
          return RefreshIndicator(
            onRefresh: () {
              _removed.clear();
              return reload();
            },
            child: CustomScrollView(
              slivers: [
                const SliverToBoxAdapter(child: SizedBox(height: Spacing.lg)),
                SliverProductGrid(
                  products: products,
                  trailingOf: (product) => IconButton(
                    tooltip: l10n.wishlistRemove,
                    onPressed: () => _remove(product),
                    icon: const Icon(Icons.favorite),
                    color: Theme.of(context).colorScheme.error,
                  ),
                ),
                const SliverToBoxAdapter(child: SizedBox(height: Spacing.xl)),
              ],
            ),
          );
        },
      ),
    );
  }
}
