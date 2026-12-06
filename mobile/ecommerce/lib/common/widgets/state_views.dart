import 'package:material_ui/material_ui.dart';

import '../../constants/theme.dart';
import '../../l10n/generated/app_localizations.dart';
import '../../utils/errors.dart';

class ErrorView extends StatelessWidget {
  const ErrorView({super.key, required this.error, this.onRetry});

  final Object error;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return MessageView(
      icon: Icons.cloud_off_outlined,
      message: errorMessage(error, l10n),
      action: onRetry == null ? null : OutlinedButton(onPressed: onRetry, child: Text(l10n.retry)),
    );
  }
}

class MessageView extends StatelessWidget {
  const MessageView({super.key, required this.icon, required this.message, this.action, this.iconColor});

  final IconData icon;
  final String message;
  final Widget? action;
  final Color? iconColor;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(Spacing.xl),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 48, color: iconColor ?? muted),
            const SizedBox(height: Spacing.md),
            Text(
              message,
              textAlign: TextAlign.center,
              style: TextStyle(color: muted),
            ),
            if (action != null) ...[const SizedBox(height: Spacing.lg), action!],
          ],
        ),
      ),
    );
  }
}
