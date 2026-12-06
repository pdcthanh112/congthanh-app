import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/bottom_bar.dart';
import '../../../common/widgets/loader.dart';
import '../../../common/widgets/sign_in_prompt.dart';
import '../../../common/widgets/state_views.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../providers/cart_provider.dart';
import '../../auth/auth_provider.dart';
import '../widgets/cart_product.dart';
import '../widgets/cart_subtotal.dart';

/// Tab giỏ hàng: các dòng hàng, cảnh báo tồn kho, tạm tính và nút đặt hàng.
class CartScreen extends StatelessWidget {
  const CartScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final signedIn = context.select<AuthProvider, bool>((a) => a.isSignedIn);
    final cartState = context.watch<CartProvider>();
    final cart = cartState.cart;

    final Widget body;
    if (!signedIn) {
      body = const SignInPrompt(icon: Icons.shopping_cart_outlined);
    } else if (cartState.error != null && cart.lines.isEmpty) {
      body = ErrorView(error: cartState.error!, onRetry: cartState.refresh);
    } else if (cartState.loading && cart.lines.isEmpty) {
      body = const Loader();
    } else if (cart.lines.isEmpty) {
      body = RefreshIndicator(
        onRefresh: cartState.refresh,
        child: LayoutBuilder(
          builder: (context, constraints) => SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            child: SizedBox(
              height: constraints.maxHeight,
              child: MessageView(
                icon: Icons.shopping_cart_outlined,
                message: l10n.cartEmpty,
                action: FilledButton(
                  onPressed: () => context.read<TabSelection>().value = AppTab.home,
                  child: Text(l10n.goShopping),
                ),
              ),
            ),
          ),
        ),
      );
    } else {
      body = RefreshIndicator(
        onRefresh: cartState.refresh,
        child: ListView.separated(
          itemCount: cart.lines.length,
          separatorBuilder: (_, _) => const Divider(),
          itemBuilder: (_, i) => CartProduct(line: cart.lines[i]),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: Text(l10n.tabCart)),
      body: body,
      bottomNavigationBar: signedIn && cart.lines.isNotEmpty ? CartSubtotal(cart: cart) : null,
    );
  }
}
