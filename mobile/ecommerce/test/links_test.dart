import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/utils/links.dart';

void main() {
  test('reads category slug from banner path', () {
    final link = AppLink.parse('/category/fashion');

    expect(link, isA<CategoryLink>().having((l) => l.idOrSlug, 'idOrSlug', 'fashion'));
  });

  test('ignores locale prefix and absolute storefront url', () {
    final link = AppLink.parse('https://shop.example.com/vi/product/ao-thun');

    expect(link, isA<ProductLink>().having((l) => l.slug, 'slug', 'ao-thun'));
  });

  test('reads search keyword', () {
    expect(AppLink.parse('/search?q=giay'), isA<SearchLink>().having((l) => l.keyword, 'keyword', 'giay'));
  });

  test('returns null for paths the app cannot open', () {
    expect(AppLink.parse(null), isNull);
    expect(AppLink.parse('/about'), isNull);
    expect(AppLink.parse('/search'), isNull);
    expect(AppLink.parse('mailto:hi@example.com'), isNull);
  });
}
