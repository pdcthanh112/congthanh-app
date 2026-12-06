import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../features/auth/auth_provider.dart';
import '../../l10n/generated/app_localizations.dart';
import '../../utils/errors.dart';
import 'state_views.dart';

class SignInPrompt extends StatelessWidget {
  const SignInPrompt({super.key, this.icon = Icons.person_outline});

  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return MessageView(
      icon: icon,
      message: l10n.signInHint,
      action: FilledButton(onPressed: () => signInWithFeedback(context), child: Text(l10n.signIn)),
    );
  }
}

Future<bool> signInWithFeedback(BuildContext context) async {
  final auth = context.read<AuthProvider>();
  final messenger = ScaffoldMessenger.of(context);
  final l10n = AppLocalizations.of(context);
  try {
    return await auth.signIn();
  } on Object catch (e) {
    debugPrint('sign in failed: $e');
    messenger.showSnackBar(SnackBar(content: Text(errorMessage(e, l10n))));
    return false;
  }
}
