import 'package:material_ui/material_ui.dart';

import '../../../common/widgets/app_image.dart';

class ProductGallery extends StatefulWidget {
  const ProductGallery({super.key, required this.images, required this.name});

  final List<String> images;
  final String name;

  @override
  State<ProductGallery> createState() => _ProductGalleryState();
}

class _ProductGalleryState extends State<ProductGallery> {
  int _page = 0;

  @override
  void didUpdateWidget(ProductGallery old) {
    super.didUpdateWidget(old);
    if (old.images != widget.images) _page = 0;
  }

  @override
  Widget build(BuildContext context) {
    final images = widget.images;
    return AspectRatio(
      aspectRatio: 1,
      child: Stack(
        children: [
          PageView.builder(
            key: ValueKey(images.join('|')),
            itemCount: images.isEmpty ? 1 : images.length,
            onPageChanged: (i) => setState(() => _page = i),
            itemBuilder: (_, i) => AppImage(url: images.isEmpty ? null : images[i], semanticLabel: widget.name),
          ),
          if (images.length > 1)
            Positioned(
              right: 12,
              bottom: 12,
              child: DecoratedBox(
                decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(12)),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  child: Text('${_page + 1}/${images.length}', style: const TextStyle(color: Colors.white)),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
