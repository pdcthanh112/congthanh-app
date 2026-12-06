import '../../../graphql/client.dart';
import '../../../graphql/documents.dart';
import '../../../models/cart.dart';
import '../../../models/json.dart';

/// Mọi mutation giỏ trả giỏ mới, nên không cần tải lại sau khi sửa.
class CartService {
  CartService(this._client);

  final GraphQLClient _client;

  Future<Cart> myCart() async => Cart.fromJson((await _client.request(myCartQuery)).object('myCart'));

  Future<Cart> add(String productId, int quantity) async => Cart.fromJson(
    (await _client.request(addToCartMutation, {'productId': productId, 'quantity': quantity})).object('addToCart'),
  );

  /// quantity = 0 thì server xoá dòng.
  Future<Cart> update(String itemId, int quantity) async => Cart.fromJson(
    (await _client.request(updateCartItemMutation, {'itemId': itemId, 'quantity': quantity})).object('updateCartItem'),
  );

  Future<Cart> remove(String itemId) async =>
      Cart.fromJson((await _client.request(removeCartItemMutation, {'itemId': itemId})).object('removeCartItem'));
}
