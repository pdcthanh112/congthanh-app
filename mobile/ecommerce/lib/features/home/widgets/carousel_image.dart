import 'package:material_ui/material_ui.dart';

import '../../../common/widgets/app_image.dart';
import '../../../constants/theme.dart';
import '../../../models/catalog.dart';
import '../../../utils/app_navigation.dart';

/// Tỷ lệ banner trang chủ, giống ảnh admin tải lên ở catalog-service (ADR 0039).
const _bannerAspectRatio = 16 / 7;

/// Dải banner trượt ngang; bấm mở đích của banner nếu app hiểu được đường dẫn.
class CarouselImage extends StatefulWidget {
  const CarouselImage({super.key, required this.banners});

  final List<HomeBanner> banners;

  @override
  State<CarouselImage> createState() => _CarouselImageState();
}

class _CarouselImageState extends State<CarouselImage> {
  int _page = 0;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      children: [
        AspectRatio(
          aspectRatio: _bannerAspectRatio,
          child: PageView.builder(
            itemCount: widget.banners.length,
            onPageChanged: (i) => setState(() => _page = i),
            itemBuilder: (context, i) {
              final banner = widget.banners[i];
              return Padding(
                padding: const EdgeInsets.symmetric(horizontal: Spacing.lg),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(AppRadius.large),
                  child: InkWell(
                    onTap: () => openStorefrontLink(context, banner.linkUrl),
                    child: AppImage(url: banner.imageUrl, semanticLabel: banner.title),
                  ),
                ),
              );
            },
          ),
        ),
        if (widget.banners.length > 1)
          Padding(
            padding: const EdgeInsets.only(top: Spacing.sm),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                for (var i = 0; i < widget.banners.length; i++)
                  Container(
                    width: i == _page ? 16 : 6,
                    height: 6,
                    margin: const EdgeInsets.symmetric(horizontal: 2),
                    decoration: BoxDecoration(
                      color: i == _page ? scheme.primary : scheme.outlineVariant,
                      borderRadius: BorderRadius.circular(3),
                    ),
                  ),
              ],
            ),
          ),
      ],
    );
  }
}
