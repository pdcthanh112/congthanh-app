import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/constants/status.dart';
import 'package:mobile/models/address.dart';

void main() {
  test('empty draft reports every required field', () {
    expect(const AddressDraft().invalidFields(), {
      AddressField.fullName,
      AddressField.phoneNumber,
      AddressField.addressLine,
      AddressField.countryCode,
    });
  });

  test('country code must be two letters', () {
    const draft = AddressDraft(fullName: 'An', phoneNumber: '090', addressLine: '1 Le Loi', countryCode: 'VNM');

    expect(draft.invalidFields(), {AddressField.countryCode});
  });

  test('input trims values, upper-cases country and nulls empty postal code', () {
    const draft = AddressDraft(
      label: AddressLabel.office,
      fullName: ' An ',
      phoneNumber: ' 090 ',
      addressLine: ' 1 Le Loi ',
      postalCode: '  ',
      countryCode: 'vn',
    );

    expect(draft.toInput(), {
      'label': 'OFFICE',
      'fullName': 'An',
      'phoneNumber': '090',
      'addressLine': '1 Le Loi',
      'postalCode': null,
      'countryCode': 'VN',
    });
  });
}
