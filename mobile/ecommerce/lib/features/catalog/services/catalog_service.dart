import '../../../constants/limits.dart';
import '../../../constants/status.dart';
import '../../../graphql/client.dart';
import '../../../graphql/documents.dart';
import '../../../models/catalog.dart';
import '../../../models/json.dart';
import '../../../models/product.dart';

class HomeData {
  const HomeData({required this.banners, required this.rootCategories, required this.trending});

  final List<HomeBanner> banners;
  final List<Category> rootCategories;
  final List<ProductCard> trending;
}

/// Id Snowflake toàn chữ số; còn lại coi là slug (link banner của web dùng slug).
final _snowflakeId = RegExp(r'^\d+$');

class CatalogService {
  CatalogService(this._client);

  final GraphQLClient _client;

  Future<HomeData> home() async {
    final data = await _client.request(homeQuery, {'limit': homeSectionSize});
    return HomeData(
      banners: data.list('banners', HomeBanner.fromJson),
      rootCategories: data.list('categories', Category.fromJson).where((c) => c.parentId == null).toList(),
      trending: data.list('trendingProducts', (r) => ProductCard.fromJson(r.object('product'))),
    );
  }

  /// Gợi ý riêng; khách vãng lai vẫn có (theo xu hướng) nên không cần đăng nhập.
  Future<List<ProductCard>> recommendedForYou() async {
    final data = await _client.request(recommendedForYouQuery, {'limit': homeSectionSize});
    return data.list('recommendedForYou', (r) => ProductCard.fromJson(r.object('product')));
  }

  /// Danh mục theo id hoặc slug; null khi không có.
  Future<Category?> category(String idOrSlug) async {
    final vars = _snowflakeId.hasMatch(idOrSlug) ? {'id': idOrSlug} : {'slug': idOrSlug};
    final data = await _client.request(categoryQuery, vars);
    final json = data.objectOrNull('category');
    return json == null ? null : Category.fromJson(json);
  }

  /// Tìm/duyệt sản phẩm qua search-service (ADR 0030).
  Future<ProductSearchPage> search({
    String? text,
    String? categoryId,
    required ProductSort sort,
    required int page,
  }) async {
    final data = await _client.request(searchCatalogQuery, {
      'input': {
        'text': (text?.trim().isEmpty ?? true) ? null : text!.trim(),
        'categoryId': categoryId,
        'sort': sort.graphqlValue,
        'page': page,
        'limit': pageSize,
      },
    });
    return ProductSearchPage.fromJson(data.object('searchCatalog'));
  }

  Future<List<String>> trendingSearches() async =>
      (await _client.request(trendingSearchesQuery, {'limit': 10})).strings('trendingSearches');

  /// Từ khoá tìm gần đây của người đang đăng nhập.
  Future<List<String>> recentSearches() async {
    final data = await _client.request(recentSearchesQuery, {'limit': 10});
    return data.object('me').list('recentSearches', (e) => e.string('keyword'));
  }

  Future<void> recordSearch(String keyword) => _client.request(recordSearchMutation, {'keyword': keyword});

  Future<ProductDetail?> product({String? slug, String? id}) async {
    final data = await _client.request(productDetailQuery, id != null ? {'id': id} : {'slug': slug});
    final json = data.objectOrNull('product');
    return json == null ? null : ProductDetail.fromJson(json);
  }

  Future<List<ProductCard>> similarProducts(String productId) async {
    final data = await _client.request(similarProductsQuery, {'productId': productId, 'limit': homeSectionSize});
    final product = data.objectOrNull('product');
    if (product == null) return const [];
    return product.list('recommendations', (r) => ProductCard.fromJson(r.object('product')));
  }

  /// Tín hiệu xem sản phẩm cho gợi ý.
  Future<void> trackProductView(String productId) =>
      _client.request(trackProductViewMutation, {'productId': productId});
}
