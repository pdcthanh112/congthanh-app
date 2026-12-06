import 'package:material_ui/material_ui.dart';

import '../../constants/theme.dart';
import '../../models/catalog.dart';
import '../../models/product.dart';
import 'loader.dart';
import 'product_grid.dart';
import 'state_views.dart';

class PagedProducts extends StatefulWidget {
  const PagedProducts({
    super.key,
    required this.fetch,
    required this.emptyMessage,
    this.header = const [],
    this.onLoaded,
  });

  final Future<ProductSearchPage> Function(int page) fetch;
  final String emptyMessage;
  final List<Widget> header;

  final ValueChanged<int>? onLoaded;

  @override
  State<PagedProducts> createState() => _PagedProductsState();
}

const _loadMoreThreshold = 600.0;

class _PagedProductsState extends State<PagedProducts> {
  final _items = <ProductCard>[];
  int _page = 0;
  bool _hasMore = true;
  bool _loading = false;
  Object? _error;

  @override
  void initState() {
    super.initState();
    _loadMore();
  }

  Future<void> _loadMore() async {
    if (_loading || !_hasMore) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final next = await widget.fetch(_page + 1);
      if (!mounted) return;
      setState(() {
        _items.addAll(next.items);
        _page = next.page;
        _hasMore = next.hasMore && next.items.isNotEmpty;
      });
      if (next.page == 1) widget.onLoaded?.call(next.total);
    } on Object catch (e) {
      if (mounted) setState(() => _error = e);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _refresh() async {
    setState(() {
      _items.clear();
      _page = 0;
      _hasMore = true;
    });
    await _loadMore();
  }

  @override
  Widget build(BuildContext context) {
    final firstPage = _items.isEmpty;
    final Widget tail;
    if (_error != null && firstPage) {
      tail = SliverFillRemaining(
        hasScrollBody: false,
        child: ErrorView(error: _error!, onRetry: _loadMore),
      );
    } else if (_error != null) {
      tail = SliverToBoxAdapter(
        child: ErrorView(error: _error!, onRetry: _loadMore),
      );
    } else if (_loading && firstPage) {
      tail = const SliverFillRemaining(hasScrollBody: false, child: Loader());
    } else if (firstPage) {
      tail = SliverFillRemaining(
        hasScrollBody: false,
        child: MessageView(icon: Icons.search_off, message: widget.emptyMessage),
      );
    } else {
      tail = SliverToBoxAdapter(
        child: Padding(
          padding: const EdgeInsets.all(Spacing.lg),
          child: _loading ? const Loader() : const SizedBox.shrink(),
        ),
      );
    }

    return NotificationListener<ScrollNotification>(
      onNotification: (n) {
        if (n.metrics.extentAfter < _loadMoreThreshold && _error == null) _loadMore();
        return false;
      },
      child: RefreshIndicator(
        onRefresh: _refresh,
        child: CustomScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            ...widget.header,
            if (!firstPage) SliverProductGrid(products: _items),
            tail,
          ],
        ),
      ),
    );
  }
}

class SortMenu<T> extends StatelessWidget {
  const SortMenu({
    super.key,
    required this.value,
    required this.values,
    required this.labelOf,
    required this.onChanged,
  });

  final T value;
  final List<T> values;
  final String Function(T) labelOf;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) => PopupMenuButton<T>(
    initialValue: value,
    onSelected: onChanged,
    itemBuilder: (_) => [for (final v in values) PopupMenuItem(value: v, child: Text(labelOf(v)))],
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: Spacing.sm, vertical: Spacing.xs),
      child: Row(mainAxisSize: MainAxisSize.min, children: [Text(labelOf(value)), const Icon(Icons.arrow_drop_down)]),
    ),
  );
}
