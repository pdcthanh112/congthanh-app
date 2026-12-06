import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../features/account/screens/account_screen.dart';
import '../../features/cart/screens/cart_screen.dart';
import '../../features/home/screens/home_screen.dart';
import '../../features/search/screens/search_screen.dart';
import '../../l10n/generated/app_localizations.dart';
import '../../providers/cart_provider.dart';

enum AppTab { home, search, cart, account }

/// Tab đang mở; màn hình con đổi tab qua `context.read<TabSelection>().value = AppTab.x`.
class TabSelection extends ValueNotifier<AppTab> {
  TabSelection() : super(AppTab.home);
}

/// Khung chính bốn tab; IndexedStack giữ trạng thái cuộn của từng tab.
class BottomBar extends StatelessWidget {
  const BottomBar({super.key});

  static const routeName = '/';

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final tab = context.watch<TabSelection>().value;
    final itemCount = context.select<CartProvider, int>((c) => c.cart.itemCount);
    return Scaffold(
      body: IndexedStack(
        index: tab.index,
        children: const [HomeScreen(), SearchScreen(), CartScreen(), AccountScreen()],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: tab.index,
        onDestinationSelected: (i) => context.read<TabSelection>().value = AppTab.values[i],
        destinations: [
          NavigationDestination(
            icon: const Icon(Icons.home_outlined),
            selectedIcon: const Icon(Icons.home),
            label: l10n.tabHome,
          ),
          NavigationDestination(icon: const Icon(Icons.search), label: l10n.tabSearch),
          NavigationDestination(
            icon: Badge(
              isLabelVisible: itemCount > 0,
              label: Text('$itemCount'),
              child: const Icon(Icons.shopping_cart_outlined),
            ),
            selectedIcon: Badge(
              isLabelVisible: itemCount > 0,
              label: Text('$itemCount'),
              child: const Icon(Icons.shopping_cart),
            ),
            label: l10n.tabCart,
          ),
          NavigationDestination(
            icon: const Icon(Icons.person_outline),
            selectedIcon: const Icon(Icons.person),
            label: l10n.tabAccount,
          ),
        ],
      ),
    );
  }
}
