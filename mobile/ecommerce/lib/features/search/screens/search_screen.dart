import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../common/widgets/paged_products.dart';
import '../../../constants/limits.dart';
import '../../../constants/status.dart';
import '../../../constants/theme.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../utils/labels.dart';
import '../../auth/auth_provider.dart';
import '../../catalog/services/catalog_service.dart';
import '../widget/searched_product.dart';

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key, this.initialKeyword});

  static const routeName = '/search';

  final String? initialKeyword;

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  late final _controller = TextEditingController(text: widget.initialKeyword);
  late String _keyword = widget.initialKeyword?.trim() ?? '';
  ProductSort _sort = ProductSort.relevance;
  int? _total;
  Timer? _debounce;

  @override
  void dispose() {
    _debounce?.cancel();
    _controller.dispose();
    super.dispose();
  }

  void _onChanged(String text) {
    _debounce?.cancel();
    _debounce = Timer(searchDebounce, () => _search(text));
  }

  void _search(String text) {
    _debounce?.cancel();
    final keyword = text.trim();
    if (keyword == _keyword) return;
    setState(() {
      _keyword = keyword;
      _total = null;
    });
  }

  void _submit(String text) {
    _search(text);
    final keyword = text.trim();
    if (keyword.isEmpty || !context.read<AuthProvider>().isSignedIn) return;

    unawaited(
      context
          .read<CatalogService>()
          .recordSearch(keyword)
          .catchError((Object e) => debugPrint('record search failed: $e')),
    );
  }

  void _pick(String keyword) {
    _controller.text = keyword;
    _submit(keyword);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final catalog = context.read<CatalogService>();
    final canPop = Navigator.canPop(context) && widget.initialKeyword != null;
    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: canPop,
        titleSpacing: canPop ? 0 : Spacing.lg,
        title: TextField(
          controller: _controller,
          autofocus: false,
          textInputAction: TextInputAction.search,
          onChanged: _onChanged,
          onSubmitted: _submit,
          decoration: InputDecoration(
            hintText: l10n.searchPlaceholder,
            prefixIcon: const Icon(Icons.search),
            isDense: true,
            suffixIcon: _keyword.isEmpty
                ? null
                : IconButton(
                    tooltip: l10n.cancel,
                    icon: const Icon(Icons.close),
                    onPressed: () {
                      _controller.clear();
                      _search('');
                    },
                  ),
          ),
        ),
      ),
      body: _keyword.isEmpty
          ? SearchSuggestions(onPick: _pick)
          : PagedProducts(
              key: ValueKey((_keyword, _sort)),
              fetch: (page) => catalog.search(text: _keyword, sort: _sort, page: page),
              emptyMessage: l10n.searchNoResults(_keyword),
              onLoaded: (total) => setState(() => _total = total),
              header: [
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(Spacing.lg, Spacing.sm, Spacing.sm, Spacing.sm),
                    child: Row(
                      children: [
                        Expanded(child: Text(_total == null ? '' : l10n.searchResults(_total!))),
                        SortMenu(
                          value: _sort,
                          values: ProductSort.values,
                          labelOf: l10n.sortLabel,
                          onChanged: (sort) => setState(() => _sort = sort),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
    );
  }
}
