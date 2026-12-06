import '../../../graphql/client.dart';
import '../../../graphql/documents.dart';
import '../../../models/address.dart';
import '../../../models/json.dart';

class AddressService {
  AddressService(this._client);

  final GraphQLClient _client;

  Future<List<ShippingAddress>> myAddresses() async =>
      (await _client.request(myAddressesQuery)).object('me').list('shippingAddresses', ShippingAddress.fromJson);

  Future<void> add(AddressDraft draft, {required bool makeDefault}) =>
      _client.request(addAddressMutation, {'input': draft.toInput(), 'makeDefault': makeDefault});

  Future<void> update(String id, AddressDraft draft) =>
      _client.request(updateAddressMutation, {'id': id, 'input': draft.toInput()});

  Future<void> delete(String id) => _client.request(deleteAddressMutation, {'id': id});

  Future<void> setDefault(String id) => _client.request(setDefaultAddressMutation, {'id': id});
}
