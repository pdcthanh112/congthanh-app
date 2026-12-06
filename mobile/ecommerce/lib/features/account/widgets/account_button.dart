import 'package:material_ui/material_ui.dart';

/// Một dòng menu trong tab tài khoản.
class AccountButton extends StatelessWidget {
  const AccountButton({super.key, required this.icon, required this.text, required this.onTap});

  final IconData icon;
  final String text;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) =>
      ListTile(leading: Icon(icon), title: Text(text), trailing: const Icon(Icons.chevron_right), onTap: onTap);
}
