import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/async_view.dart';
import '../../../common/widgets/state_views.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/address.dart';
import '../../../utils/errors.dart';
import '../../../utils/labels.dart';
import '../services/address_services.dart';
import 'address_form_screen.dart';

enum _AddressAction { setDefault, edit, delete }

/// Sổ địa chỉ; ở chế độ [selecting] (từ trang đặt hàng) bấm một địa chỉ để trả về nơi gọi.
class AddressScreen extends StatefulWidget {
  const AddressScreen({super.key, this.selecting = false});

  static const routeName = '/addresses';

  final bool selecting;

  @override
  State<AddressScreen> createState() => _AddressScreenState();
}

class _AddressScreenState extends State<AddressScreen> {
  /// Đổi key để AsyncView tải lại sau khi thêm/sửa/xoá.
  int _version = 0;

  void _reload() => setState(() => _version++);

  Future<void> _openForm([ShippingAddress? address]) async {
    final saved = await Navigator.pushNamed<bool>(context, AddressFormScreen.routeName, arguments: address);
    if (saved == true) _reload();
  }

  Future<void> _handle(_AddressAction action, ShippingAddress address) async {
    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final service = context.read<AddressService>();
    try {
      switch (action) {
        case _AddressAction.edit:
          await _openForm(address);
          return;
        case _AddressAction.setDefault:
          await service.setDefault(address.id);
        case _AddressAction.delete:
          final confirmed = await showDialog<bool>(
            context: context,
            builder: (context) => AlertDialog(
              content: Text(l10n.addressDeleteConfirm),
              actions: [
                TextButton(onPressed: () => Navigator.pop(context, false), child: Text(l10n.cancel)),
                FilledButton(onPressed: () => Navigator.pop(context, true), child: Text(l10n.delete)),
              ],
            ),
          );
          if (confirmed != true) return;
          await service.delete(address.id);
      }
      _reload();
    } on Object catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(errorMessage(e, l10n))));
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(widget.selecting ? l10n.shippingAddress : l10n.addressBook)),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openForm,
        icon: const Icon(Icons.add),
        label: Text(l10n.addressAdd),
      ),
      body: AsyncView<List<ShippingAddress>>(
        key: ValueKey(_version),
        load: context.read<AddressService>().myAddresses,
        builder: (context, addresses, reload) => addresses.isEmpty
            ? MessageView(icon: Icons.location_on_outlined, message: l10n.addressEmpty)
            : RefreshIndicator(
                onRefresh: reload,
                child: ListView.separated(
                  padding: const EdgeInsets.only(bottom: 96),
                  itemCount: addresses.length,
                  separatorBuilder: (_, _) => const Divider(),
                  itemBuilder: (context, i) {
                    final address = addresses[i];
                    return ListTile(
                      leading: const Icon(Icons.location_on_outlined),
                      title: Text('${address.fullName} · ${address.phoneNumber}'),
                      subtitle: Text(
                        [
                          l10n.addressLabel(address.label),
                          if (address.isDefault) l10n.addressDefault,
                          address.oneLine,
                        ].join(' · '),
                      ),
                      onTap: widget.selecting ? () => Navigator.pop(context, address) : () => _openForm(address),
                      trailing: PopupMenuButton<_AddressAction>(
                        onSelected: (action) => _handle(action, address),
                        itemBuilder: (_) => [
                          if (!address.isDefault)
                            PopupMenuItem(value: _AddressAction.setDefault, child: Text(l10n.addressSetDefault)),
                          PopupMenuItem(value: _AddressAction.edit, child: Text(l10n.edit)),
                          PopupMenuItem(value: _AddressAction.delete, child: Text(l10n.delete)),
                        ],
                      ),
                    );
                  },
                ),
              ),
      ),
    );
  }
}
