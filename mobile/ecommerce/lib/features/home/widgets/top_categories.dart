import 'package:material_ui/material_ui.dart';

import '../../../common/widgets/app_image.dart';
import '../../../constants/theme.dart';
import '../../../models/catalog.dart';
import '../screens/category_deals_screen.dart';

const _tileSize = 64.0;

/// Danh mục gốc dạng ô tròn cuộn ngang.
class TopCategories extends StatelessWidget {
  const TopCategories({super.key, required this.categories});

  final List<CategoryRef> categories;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: _tileSize + 48,
    child: ListView.separated(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: Spacing.lg),
      itemCount: categories.length,
      separatorBuilder: (_, _) => const SizedBox(width: Spacing.md),
      itemBuilder: (context, i) {
        final category = categories[i];
        return InkWell(
          borderRadius: BorderRadius.circular(AppRadius.medium),
          onTap: () => Navigator.pushNamed(context, CategoryDealsScreen.routeName, arguments: category.id),
          child: SizedBox(
            width: _tileSize + Spacing.lg,
            child: Column(
              children: [
                ClipOval(
                  child: SizedBox.square(
                    dimension: _tileSize,
                    child: AppImage(url: category.image),
                  ),
                ),
                const SizedBox(height: Spacing.xs),
                Text(category.name, maxLines: 2, textAlign: TextAlign.center, overflow: TextOverflow.ellipsis),
              ],
            ),
          ),
        );
      },
    ),
  );
}
