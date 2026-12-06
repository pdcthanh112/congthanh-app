import 'package:material_ui/material_ui.dart';

import 'common/widgets/bottom_bar.dart';
import 'features/address/screens/address_form_screen.dart';
import 'features/address/screens/address_screen.dart';
import 'features/auth/screens/auth_screen.dart';
import 'features/checkout/screens/checkout_result_screen.dart';
import 'features/checkout/screens/checkout_screen.dart';
import 'features/home/screens/category_deals_screen.dart';
import 'features/order_details/screens/order_details.dart';
import 'features/order_details/screens/orders_screen.dart';
import 'features/product_details/screens/product_details_screen.dart';
import 'features/search/screens/search_screen.dart';
import 'features/wishlist/screens/wishlist_screen.dart';
import 'models/address.dart';
import 'models/checkout.dart';

Route<dynamic> generateRoute(RouteSettings settings) {
  final args = settings.arguments;
  final Widget page = switch (settings.name) {
    BottomBar.routeName => const BottomBar(),
    AuthScreen.routeName => const AuthScreen(),
    CategoryDealsScreen.routeName => CategoryDealsScreen(idOrSlug: args! as String),
    SearchScreen.routeName => SearchScreen(initialKeyword: args as String?),
    ProductDetailScreen.routeName => ProductDetailScreen(target: args! as ProductTarget),
    CheckoutScreen.routeName => const CheckoutScreen(),
    CheckoutResultScreen.routeName => CheckoutResultScreen(result: args! as CheckoutResult),
    OrdersScreen.routeName => const OrdersScreen(),
    OrderDetailScreen.routeName => OrderDetailScreen(orderCode: args! as String),
    AddressScreen.routeName => AddressScreen(selecting: args as bool? ?? false),
    AddressFormScreen.routeName => AddressFormScreen(address: args as ShippingAddress?),
    WishlistScreen.routeName => const WishlistScreen(),
    _ => const _UnknownRoute(),
  };
  return MaterialPageRoute(settings: settings, builder: (_) => page);
}

class _UnknownRoute extends StatelessWidget {
  const _UnknownRoute();

  @override
  Widget build(BuildContext context) => const Scaffold(body: Center(child: Icon(Icons.link_off, size: 48)));
}
