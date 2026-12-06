import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../auth/auth_provider.dart';
import '../../catalog/services/catalog_service.dart';

class SearchSuggestions extends StatefulWidget {
  const SearchSuggestions({super.key, required this.onPick});

  final ValueChanged<String> onPick;

  @override
  State<SearchSuggestions> createState() => _SearchSuggestionsState();
}

class _SearchSuggestionsState extends State<SearchSuggestions> {
  late final CatalogService _catalog = context.read<CatalogService>();
  late final Future<List<String>> _trending = _quiet(_catalog.trendingSearches());
  late final Future<List<String>> _recent = context.read<AuthProvider>().isSignedIn
      ? _quiet(_catalog.recentSearches())
      : Future.value(const []);

  static Future<List<String>> _quiet(Future<List<String>> source) => source.catchError((Object e) {
    debugPrint('search suggestions unavailable: $e');
    return const <String>[];
  });

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return ListView(
      padding: const EdgeInsets.all(Spacing.lg),
      children: [
        _KeywordGroup(title: l10n.searchRecent, keywords: _recent, onPick: widget.onPick),
        _KeywordGroup(title: l10n.searchTrending, keywords: _trending, onPick: widget.onPick),
      ],
    );
  }
}

class _KeywordGroup extends StatelessWidget {
  const _KeywordGroup({required this.title, required this.keywords, required this.onPick});

  final String title;
  final Future<List<String>> keywords;
  final ValueChanged<String> onPick;

  @override
  Widget build(BuildContext context) => FutureBuilder(
    future: keywords,
    builder: (context, snapshot) {
      final items = snapshot.data ?? const <String>[];
      if (items.isEmpty) return const SizedBox.shrink();
      return Padding(
        padding: const EdgeInsets.only(bottom: Spacing.xl),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: Theme.of(context).textTheme.titleSmall),
            const SizedBox(height: Spacing.sm),
            Wrap(
              spacing: Spacing.sm,
              runSpacing: Spacing.sm,
              children: [for (final k in items) ActionChip(label: Text(k), onPressed: () => onPick(k))],
            ),
          ],
        ),
      );
    },
  );
}
