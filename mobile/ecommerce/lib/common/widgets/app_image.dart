import 'package:cached_network_image/cached_network_image.dart';
import 'package:material_ui/material_ui.dart';

class AppImage extends StatelessWidget {
  const AppImage({super.key, required this.url, this.fit = BoxFit.cover, this.semanticLabel});

  final String? url;
  final BoxFit fit;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final placeholder = ColoredBox(
      color: Theme.of(context).colorScheme.surfaceContainerHighest,
      child: Center(child: Icon(Icons.image_outlined, color: Theme.of(context).colorScheme.onSurfaceVariant)),
    );
    final source = url;
    if (source == null || source.isEmpty) return placeholder;
    return Semantics(
      label: semanticLabel,
      image: true,
      child: CachedNetworkImage(
        imageUrl: source,
        fit: fit,
        placeholder: (_, _) => placeholder,
        errorWidget: (_, _, _) => placeholder,
      ),
    );
  }
}
