import 'package:material_ui/material_ui.dart';

import '../../constants/theme.dart';

class Stars extends StatelessWidget {
  const Stars({super.key, required this.average, required this.count, this.size = 14});

  final double average;
  final int count;
  final double size;

  @override
  Widget build(BuildContext context) {
    if (count == 0) return const SizedBox.shrink();
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(Icons.star_rounded, size: size, color: AppColors.rating),
        const SizedBox(width: 2),
        Text(
          '${average.toStringAsFixed(1)} ($count)',
          style: TextStyle(fontSize: size - 2, color: muted),
        ),
      ],
    );
  }
}
