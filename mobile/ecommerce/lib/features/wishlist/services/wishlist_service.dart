import '../../../constants/limits.dart';
import '../../../graphql/client.dart';
import '../../../graphql/documents.dart';
import '../../../models/json.dart';
import '../../../models/product.dart';

class WishlistService {
  WishlistService(this._client);

  final GraphQLClient _client;

  Future<List<ProductCard>> myWishlist() async {
    final data = await _client.request(myWishlistQuery, {'page': 1, 'size': pageSize});
    return data.object('me').object('wishlist').list('items', (i) => ProductCard.fromJson(i.object('product')));
  }

  Future<void> add(String productId) => _client.request(addToWishlistMutation, {'productId': productId});

  Future<void> remove(String productId) => _client.request(removeFromWishlistMutation, {'productId': productId});
}
