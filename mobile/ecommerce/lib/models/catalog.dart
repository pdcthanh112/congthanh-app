import '../graphql/client.dart';
import 'json.dart';
import 'product.dart';

class CategoryRef {
  const CategoryRef({required this.id, required this.name, required this.slug, this.image});

  factory CategoryRef.fromJson(Json json) => CategoryRef(
    id: json.string('id'),
    name: json.string('name'),
    slug: json.string('slug'),
    image: json.stringOrNull('image'),
  );

  final String id;
  final String name;
  final String slug;
  final String? image;
}

class Category extends CategoryRef {
  const Category({
    required super.id,
    required super.name,
    required super.slug,
    super.image,
    this.parentId,
    required this.children,
  });

  factory Category.fromJson(Json json) => Category(
    id: json.string('id'),
    name: json.string('name'),
    slug: json.string('slug'),
    image: json.stringOrNull('image'),
    parentId: json.stringOrNull('parentId'),
    children: json.list('children', CategoryRef.fromJson),
  );

  final String? parentId;
  final List<CategoryRef> children;
}

class HomeBanner {
  const HomeBanner({required this.id, required this.title, required this.imageUrl, this.linkUrl});

  factory HomeBanner.fromJson(Json json) => HomeBanner(
    id: json.string('id'),
    title: json.string('title'),
    imageUrl: json.string('imageUrl'),
    linkUrl: json.stringOrNull('linkUrl'),
  );

  final String id;
  final String title;
  final String imageUrl;

  /// Đường dẫn storefront (/category/…, /product/…) hoặc URL ngoài.
  final String? linkUrl;
}

/// Một trang kết quả searchCatalog.
class ProductSearchPage {
  const ProductSearchPage({required this.items, required this.page, required this.limit, required this.total});

  factory ProductSearchPage.fromJson(Json json) => ProductSearchPage(
    items: json.list('items', ProductCard.fromJson),
    page: json.integer('page'),
    limit: json.integer('limit'),
    total: json.integer('total'),
  );

  final List<ProductCard> items;
  final int page;
  final int limit;
  final int total;

  bool get hasMore => page * limit < total;
}
