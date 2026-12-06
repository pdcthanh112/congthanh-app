import 'dart:async';

import 'package:cupertino_ui/cupertino_ui.dart' show GlobalCupertinoLocalizations;
import 'package:flutter_localizations/flutter_localizations.dart' show GlobalWidgetsLocalizations;
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'common/widgets/bottom_bar.dart';
import 'config/env.dart';
import 'constants/theme.dart';
import 'features/address/services/address_services.dart';
import 'features/auth/auth_provider.dart';
import 'features/auth/keycloak.dart';
import 'features/auth/token_store.dart';
import 'features/cart/services/cart_services.dart';
import 'features/catalog/services/catalog_service.dart';
import 'features/checkout/services/checkout_service.dart';
import 'features/order_details/services/order_services.dart';
import 'features/wishlist/services/wishlist_service.dart';
import 'graphql/client.dart';
import 'l10n/generated/app_localizations.dart';
import 'providers/cart_provider.dart';
import 'router.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  Env.validate();

  final auth = AuthProvider(keycloak: KeycloakAuth(), store: TokenStore());
  final client = GraphQLClient(auth: auth);
  final cart = CartProvider(CartService(client));
  auth.onSessionChanged = () {
    if (auth.isSignedIn) {
      unawaited(cart.refresh());
    } else {
      cart.clear();
    }
  };

  await auth.restore();
  if (auth.isSignedIn) unawaited(cart.refresh());

  runApp(
    MultiProvider(
      providers: [
        Provider.value(value: client),
        Provider(create: (_) => CatalogService(client)),
        Provider(create: (_) => WishlistService(client)),
        Provider(create: (_) => AddressService(client)),
        Provider(create: (_) => OrderService(client)),
        Provider(create: (_) => CheckoutService(client)),
        ChangeNotifierProvider.value(value: auth),
        ChangeNotifierProvider.value(value: cart),
        ChangeNotifierProvider(create: (_) => TabSelection()),
      ],
      child: const StorefrontApp(),
    ),
  );
}

class StorefrontApp extends StatelessWidget {
  const StorefrontApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    onGenerateTitle: (context) => AppLocalizations.of(context).appName,
    theme: buildTheme(Brightness.light),
    darkTheme: buildTheme(Brightness.dark),
    localizationsDelegates: const [
      AppLocalizations.delegate,
      GlobalMaterialLocalizations.delegate,
      GlobalWidgetsLocalizations.delegate,
      GlobalCupertinoLocalizations.delegate,
    ],
    supportedLocales: AppLocalizations.supportedLocales,
    initialRoute: BottomBar.routeName,
    onGenerateRoute: generateRoute,
  );
}
