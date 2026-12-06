import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/bottom_bar.dart';
import '../../../common/widgets/price_text.dart';
import '../../../common/widgets/quantity_stepper.dart';
import '../../../common/widgets/sign_in_prompt.dart';
import '../../../common/widgets/stars.dart';
import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/product.dart';
import '../../../providers/cart_provider.dart';
import '../../../utils/errors.dart';
import '../../auth/auth_provider.dart';
import '../../wishlist/services/wishlist_service.dart';
import '../variants.dart';
import 'product_gallery.dart';
import 'product_info_sections.dart';
import 'variant_picker.dart';

class ProductDetailView extends StatefulWidget {
  const ProductDetailView({super.key, required this.product, required this.onRefresh});

  final ProductDetail product;
  final Future<void> Function() onRefresh;

  @override
  State<ProductDetailView> createState() => _ProductDetailViewState();
}

class _ProductDetailViewState extends State<ProductDetailView> {
  OptionSelection _selection = {};
  int _quantity = 1;
  bool _adding = false;
  late bool _inWishlist = widget.product.card.inWishlist;

  ProductDetail get _product => widget.product;

  ProductVariant? get _variant => findVariant(_product.variants, _product.options.length, _selection);

  Stock? get _stock => _product.hasVariant ? _variant?.stock : _product.stock;

  bool get _purchasable {
    if (!_product.active) return false;
    if (_product.hasVariant && _variant == null) return false;
    final stock = _stock;
    return stock == null || stock.available > 0;
  }

  Future<void> _addToCart({required bool openCart}) async {
    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final tabs = context.read<TabSelection>();
    final navigator = Navigator.of(context);
    if (!context.read<AuthProvider>().isSignedIn && !await signInWithFeedback(context)) return;
    if (!mounted) return;

    setState(() => _adding = true);
    try {
      final stock = _stock;
      final quantity = stock == null ? _quantity : _quantity.clamp(1, stock.available);
      await context.read<CartProvider>().add(_variant?.id ?? _product.card.id, quantity);
      if (openCart) {
        tabs.value = AppTab.cart;
        navigator.popUntil((route) => route.isFirst);
      } else {
        messenger.showSnackBar(SnackBar(content: Text(l10n.addedToCart)));
      }
    } on Object catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(errorMessage(e, l10n))));
    } finally {
      if (mounted) setState(() => _adding = false);
    }
  }

  Future<void> _toggleWishlist() async {
    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final wishlist = context.read<WishlistService>();
    if (!context.read<AuthProvider>().isSignedIn && !await signInWithFeedback(context)) return;
    if (!mounted) return;

    final next = !_inWishlist;
    setState(() => _inWishlist = next);
    try {
      if (next) {
        await wishlist.add(_product.card.id);
      } else {
        await wishlist.remove(_product.card.id);
      }
    } on Object catch (e) {
      if (mounted) setState(() => _inWishlist = !next);
      messenger.showSnackBar(SnackBar(content: Text(errorMessage(e, l10n))));
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final card = _product.card;
    final variant = _variant;
    final images = [...?variant?.images, if (variant?.images.isEmpty ?? true) ..._product.images];
    final missingOptions = _product.options.where((o) => _selection[o.id] == null).map((o) => o.name).toList();

    return Scaffold(
      appBar: AppBar(
        actions: [
          IconButton(
            tooltip: _inWishlist ? l10n.wishlistRemove : l10n.wishlistAdd,
            onPressed: _toggleWishlist,
            icon: Icon(_inWishlist ? Icons.favorite : Icons.favorite_border),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: widget.onRefresh,
        child: ListView(
          children: [
            ProductGallery(images: images.isEmpty ? [?card.thumbnail] : images, name: card.name),
            Padding(
              padding: const EdgeInsets.all(Spacing.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(card.name, style: Theme.of(context).textTheme.titleLarge),
                  const SizedBox(height: Spacing.sm),
                  Stars(average: card.ratingAverage, count: card.ratingCount),
                  const SizedBox(height: Spacing.sm),
                  PriceText(
                    price: variant?.price ?? card.price,
                    originalPrice: variant?.price == null ? card.originalPrice : null,
                    discountPercent: variant?.price == null ? card.discountPercent : 0,
                    large: true,
                  ),
                  const SizedBox(height: Spacing.sm),
                  StockLabel(stock: _stock, active: _product.active),
                  if (_product.options.isNotEmpty) ...[
                    const SizedBox(height: Spacing.lg),
                    VariantPicker(
                      options: _product.options,
                      variants: _product.variants,
                      selection: _selection,
                      onChanged: (next) => setState(() => _selection = next),
                    ),
                  ],
                  const SizedBox(height: Spacing.lg),
                  QuantityStepper(
                    quantity: _quantity,
                    enabled: _purchasable,
                    onChanged: (q) => setState(() => _quantity = q),
                  ),
                ],
              ),
            ),
            ProductInfoSections(product: _product),
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(Spacing.lg),
          child: Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: _purchasable && !_adding ? () => _addToCart(openCart: false) : null,
                  child: Text(
                    missingOptions.isNotEmpty && _product.hasVariant
                        ? l10n.chooseOptions(missingOptions.join(', '))
                        : l10n.addToCart,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ),
              const SizedBox(width: Spacing.md),
              Expanded(
                child: FilledButton(
                  onPressed: _purchasable && !_adding ? () => _addToCart(openCart: true) : null,
                  child: Text(l10n.checkout),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Dòng trạng thái tồn kho dưới giá.
class StockLabel extends StatelessWidget {
  const StockLabel({super.key, required this.stock, required this.active});

  final Stock? stock;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final current = stock;
    final (text, color) = switch (current) {
      _ when !active => (l10n.issueUnavailable, Theme.of(context).colorScheme.error),
      null => (null, null),
      Stock(available: <= 0) => (l10n.outOfStock, Theme.of(context).colorScheme.error),
      Stock(status: StockStatus.lowStock, :final available) => (l10n.lowStock(available), AppColors.warning),
      Stock(:final available) => (l10n.inStock(available), AppColors.success),
    };
    if (text == null) return const SizedBox.shrink();
    return Text(
      text,
      style: TextStyle(color: color, fontWeight: FontWeight.w500),
    );
  }
}
