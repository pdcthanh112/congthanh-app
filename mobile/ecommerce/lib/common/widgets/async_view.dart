import 'package:material_ui/material_ui.dart';

import 'loader.dart';
import 'state_views.dart';

class AsyncView<T> extends StatefulWidget {
  const AsyncView({super.key, required this.load, required this.builder});

  final Future<T> Function() load;
  final Widget Function(BuildContext context, T data, Future<void> Function() reload) builder;

  @override
  State<AsyncView<T>> createState() => _AsyncViewState<T>();
}

class _AsyncViewState<T> extends State<AsyncView<T>> {
  late Future<T> _future = widget.load();

  Future<void> _reload() async {
    final next = widget.load();
    setState(() => _future = next);
    try {
      await next;
    } on Object {}
  }

  @override
  Widget build(BuildContext context) => FutureBuilder<T>(
    future: _future,
    builder: (context, snapshot) {
      if (snapshot.hasError) return ErrorView(error: snapshot.error!, onRetry: _reload);
      if (snapshot.connectionState != ConnectionState.done) return const Loader();
      return widget.builder(context, snapshot.data as T, _reload);
    },
  );
}
