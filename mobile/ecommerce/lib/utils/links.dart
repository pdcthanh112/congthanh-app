sealed class AppLink {
  const AppLink();

  static AppLink? parse(String? url) {
    if (url == null || url.isEmpty) return null;
    final uri = Uri.tryParse(url);
    if (uri == null) return null;
    if (uri.hasScheme && uri.scheme != 'http' && uri.scheme != 'https') return null;

    var segments = uri.pathSegments.where((s) => s.isNotEmpty).toList();
    if (segments.isNotEmpty && _locale.hasMatch(segments.first)) segments = segments.sublist(1);
    if (segments.isEmpty) return null;

    return switch (segments) {
      ['category', final key, ...] => CategoryLink(key),
      ['product', final slug, ...] => ProductLink(slug),
      ['search', ...] when (uri.queryParameters['q'] ?? '').isNotEmpty => SearchLink(uri.queryParameters['q']!),
      _ => null,
    };
  }

  static final _locale = RegExp(r'^[a-z]{2}(-[A-Z]{2})?$');
}

class CategoryLink extends AppLink {
  const CategoryLink(this.idOrSlug);
  final String idOrSlug;
}

class ProductLink extends AppLink {
  const ProductLink(this.slug);
  final String slug;
}

class SearchLink extends AppLink {
  const SearchLink(this.keyword);
  final String keyword;
}
