import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/custom_button.dart';
import '../../../common/widgets/custom_textfield.dart';
import '../../../constants/status.dart';
import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/address.dart';
import '../../../utils/errors.dart';
import '../../../utils/labels.dart';
import '../services/address_services.dart';

/// Thêm hoặc sửa địa chỉ; pop `true` khi đã lưu.
class AddressFormScreen extends StatefulWidget {
  const AddressFormScreen({super.key, this.address});

  static const routeName = '/addresses/form';

  /// Null khi thêm mới.
  final ShippingAddress? address;

  @override
  State<AddressFormScreen> createState() => _AddressFormScreenState();
}

class _AddressFormScreenState extends State<AddressFormScreen> {
  late final AddressDraft _initial = widget.address == null ? const AddressDraft() : AddressDraft.of(widget.address!);
  late AddressLabel _label = _initial.label;
  late final _fullName = TextEditingController(text: _initial.fullName);
  late final _phone = TextEditingController(text: _initial.phoneNumber);
  late final _line = TextEditingController(text: _initial.addressLine);
  late final _postalCode = TextEditingController(text: _initial.postalCode);
  late final _country = TextEditingController(text: _initial.countryCode);
  bool _makeDefault = false;
  bool _submitted = false;
  bool _saving = false;

  @override
  void dispose() {
    for (final c in [_fullName, _phone, _line, _postalCode, _country]) {
      c.dispose();
    }
    super.dispose();
  }

  AddressDraft get _draft => AddressDraft(
    label: _label,
    fullName: _fullName.text,
    phoneNumber: _phone.text,
    addressLine: _line.text,
    postalCode: _postalCode.text,
    countryCode: _country.text,
  );

  Future<void> _save() async {
    setState(() => _submitted = true);
    final draft = _draft;
    if (draft.invalidFields().isNotEmpty) return;

    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final navigator = Navigator.of(context);
    final service = context.read<AddressService>();
    setState(() => _saving = true);
    try {
      final existing = widget.address;
      if (existing == null) {
        await service.add(draft, makeDefault: _makeDefault);
      } else {
        await service.update(existing.id, draft);
      }
      navigator.pop(true);
    } on Object catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(errorMessage(e, l10n))));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final invalid = _submitted ? _draft.invalidFields() : const <AddressField>{};
    String? errorOf(AddressField field, String label) {
      if (!invalid.contains(field)) return null;
      return field == AddressField.countryCode ? l10n.countryInvalid : l10n.fieldRequired(label.toLowerCase());
    }

    return Scaffold(
      appBar: AppBar(title: Text(widget.address == null ? l10n.addressAdd : l10n.addressEdit)),
      body: ListView(
        padding: const EdgeInsets.all(Spacing.lg),
        children: [
          SegmentedButton<AddressLabel>(
            segments: [
              for (final label in AddressLabel.values)
                ButtonSegment(value: label, label: Text(l10n.addressLabel(label))),
            ],
            selected: {_label},
            onSelectionChanged: (selected) => setState(() => _label = selected.first),
          ),
          const SizedBox(height: Spacing.lg),
          CustomTextField(
            controller: _fullName,
            label: l10n.addressFullName,
            textCapitalization: TextCapitalization.words,
            error: errorOf(AddressField.fullName, l10n.addressFullName),
          ),
          const SizedBox(height: Spacing.md),
          CustomTextField(
            controller: _phone,
            label: l10n.addressPhone,
            keyboardType: TextInputType.phone,
            error: errorOf(AddressField.phoneNumber, l10n.addressPhone),
          ),
          const SizedBox(height: Spacing.md),
          CustomTextField(
            controller: _line,
            label: l10n.addressLine,
            maxLines: 2,
            error: errorOf(AddressField.addressLine, l10n.addressLine),
          ),
          const SizedBox(height: Spacing.md),
          CustomTextField(controller: _postalCode, label: l10n.addressPostalCode),
          const SizedBox(height: Spacing.md),
          CustomTextField(
            controller: _country,
            label: l10n.addressCountry,
            textCapitalization: TextCapitalization.characters,
            textInputAction: TextInputAction.done,
            error: errorOf(AddressField.countryCode, l10n.addressCountry),
          ),
          if (widget.address == null)
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(l10n.addressMakeDefault),
              value: _makeDefault,
              onChanged: (value) => setState(() => _makeDefault = value),
            ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(Spacing.lg),
          child: CustomButton(text: l10n.save, busy: _saving, onTap: _save),
        ),
      ),
    );
  }
}
