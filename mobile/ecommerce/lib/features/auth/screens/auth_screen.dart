import 'package:material_ui/material_ui.dart';

import '../../../common/widgets/sign_in_prompt.dart';
import '../../../l10n/generated/app_localizations.dart';

/// Trang đăng nhập riêng (mở từ route); đăng nhập xong thì tự đóng.
class AuthScreen extends StatelessWidget {
  const AuthScreen({super.key});

  static const routeName = '/auth';

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(AppLocalizations.of(context).signIn)),
    body: Center(
      child: FilledButton(
        onPressed: () async {
          final navigator = Navigator.of(context);
          if (await signInWithFeedback(context)) navigator.pop(true);
        },
        child: Text(AppLocalizations.of(context).signIn),
      ),
    ),
  );
}
