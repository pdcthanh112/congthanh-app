import '../constants/status.dart';
import '../graphql/client.dart';
import 'json.dart';

class ShippingAddress {
  const ShippingAddress({
    required this.id,
    required this.label,
    required this.fullName,
    required this.phoneNumber,
    required this.addressLine,
    this.postalCode,
    required this.countryCode,
    required this.isDefault,
  });

  factory ShippingAddress.fromJson(Json json) => ShippingAddress(
    id: json.string('id'),
    label: AddressLabelValue.parse(json.string('label')),
    fullName: json.string('fullName'),
    phoneNumber: json.string('phoneNumber'),
    addressLine: json.string('addressLine'),
    postalCode: json.stringOrNull('postalCode'),
    countryCode: json.string('countryCode'),
    isDefault: json.boolean('isDefault'),
  );

  final String id;
  final AddressLabel label;
  final String fullName;
  final String phoneNumber;
  final String addressLine;
  final String? postalCode;
  final String countryCode;
  final bool isDefault;

  String get oneLine =>
      [addressLine, postalCode, countryCode].whereType<String>().where((s) => s.isNotEmpty).join(', ');
}

/// Dữ liệu form địa chỉ; kiểm ở client cho phản hồi nhanh, customer-service vẫn kiểm lại.
class AddressDraft {
  const AddressDraft({
    this.label = AddressLabel.home,
    this.fullName = '',
    this.phoneNumber = '',
    this.addressLine = '',
    this.postalCode = '',
    this.countryCode = '',
  });

  factory AddressDraft.of(ShippingAddress address) => AddressDraft(
    label: address.label,
    fullName: address.fullName,
    phoneNumber: address.phoneNumber,
    addressLine: address.addressLine,
    postalCode: address.postalCode ?? '',
    countryCode: address.countryCode,
  );

  final AddressLabel label;
  final String fullName;
  final String phoneNumber;
  final String addressLine;
  final String postalCode;
  final String countryCode;

  static final _countryCode = RegExp(r'^[A-Za-z]{2}$');

  /// Trường còn sai; rỗng khi hợp lệ.
  Set<AddressField> invalidFields() => {
    if (fullName.trim().isEmpty) AddressField.fullName,
    if (phoneNumber.trim().isEmpty) AddressField.phoneNumber,
    if (addressLine.trim().isEmpty) AddressField.addressLine,
    if (!_countryCode.hasMatch(countryCode.trim())) AddressField.countryCode,
  };

  /// Biến AddressInput của supergraph: bỏ khoảng trắng, mã quốc gia viết hoa, mã bưu chính trống thành null.
  Json toInput() => {
    'label': label.graphqlValue,
    'fullName': fullName.trim(),
    'phoneNumber': phoneNumber.trim(),
    'addressLine': addressLine.trim(),
    'postalCode': postalCode.trim().isEmpty ? null : postalCode.trim(),
    'countryCode': countryCode.trim().toUpperCase(),
  };
}

enum AddressField { fullName, phoneNumber, addressLine, countryCode }
