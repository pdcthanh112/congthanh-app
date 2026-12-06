import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/sign_in_prompt.dart';
import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../address/screens/address_screen.dart';
import '../../auth/auth_provider.dart';
import '../../order_details/screens/orders_screen.dart';
import '../../wishlist/screens/wishlist_screen.dart';
import '../widgets/account_button.dart';

/// Tab tài khoản: thông tin người dùng, lối vào đơn hàng, yêu thích, sổ địa chỉ, đăng xuất.
class AccountScreen extends StatelessWidget {
  const AccountScreen({super.key});

  Future<void> _signOut(BuildContext context) async {
    final l10n = AppLocalizations.of(context);
    final auth = context.read<AuthProvider>();
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        content: Text(l10n.signOutConfirm),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: Text(l10n.cancel)),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: Text(l10n.signOut)),
        ],
      ),
    );
    if (confirmed == true) await auth.signOut();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final auth = context.watch<AuthProvider>();
    final user = auth.user;
    return Scaffold(
      appBar: AppBar(title: Text(l10n.tabAccount)),
      body: switch (auth.status) {
        AuthStatus.loading => const SizedBox.shrink(),
        AuthStatus.signedOut => const SignInPrompt(),
        AuthStatus.signedIn => ListView(
          children: [
            ListTile(
              contentPadding: const EdgeInsets.all(Spacing.lg),
              leading: CircleAvatar(
                radius: 28,
                child: Text((user?.name ?? user?.email ?? '?').characters.first.toUpperCase()),
              ),
              title: Text(user?.name ?? user?.email ?? ''),
              subtitle: user?.name != null && user?.email != null ? Text(user!.email!) : null,
            ),
            const Divider(),
            AccountButton(
              icon: Icons.receipt_long_outlined,
              text: l10n.myOrders,
              onTap: () => Navigator.pushNamed(context, OrdersScreen.routeName),
            ),
            AccountButton(
              icon: Icons.favorite_border,
              text: l10n.wishlist,
              onTap: () => Navigator.pushNamed(context, WishlistScreen.routeName),
            ),
            AccountButton(
              icon: Icons.location_on_outlined,
              text: l10n.addressBook,
              onTap: () => Navigator.pushNamed(context, AddressScreen.routeName),
            ),
            const Divider(),
            AccountButton(icon: Icons.logout, text: l10n.signOut, onTap: () => _signOut(context)),
          ],
        ),
      },
    );
  }
}
