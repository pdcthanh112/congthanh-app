import 'package:material_ui/material_ui.dart';

class CustomButton extends StatelessWidget {
  const CustomButton({super.key, required this.text, required this.onTap, this.busy = false, this.icon});

  final String text;
  final VoidCallback? onTap;
  final bool busy;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final label = busy
        ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2))
        : Text(text);
    final onPressed = busy ? null : onTap;
    if (icon == null) return FilledButton(onPressed: onPressed, child: label);
    return FilledButton.icon(onPressed: onPressed, icon: Icon(icon), label: label);
  }
}
