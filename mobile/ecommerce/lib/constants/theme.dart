import 'package:material_ui/material_ui.dart';

/// Màu suy từ màu chủ đạo storefront web (--main-color rgb(236 246 250), oklch cùng sắc h≈224):
/// primary là bản đậm cùng sắc để chữ trắng đọc được; nền tối là đen trung tính như web.
abstract final class AppColors {
  static const mainColor = Color(0xFFECF6FA);
  static const primaryLight = Color(0xFF005F78);
  static const primaryDark = Color(0xFF7CC3DD);
  static const textLight = Color(0xFF091E25);
  static const mutedLight = Color(0xFF57666C);
  static const borderLight = Color(0xFFD4E0E5);
  static const backgroundDark = Color(0xFF0D0D0D);
  static const cardDark = Color(0xFF181818);
  static const borderDark = Color(0xFF2E2E2E);
  static const rating = Color(0xFFF5A623);
  static const success = Color(0xFF2E7D32);
  static const warning = Color(0xFFB26A00);
}

abstract final class Spacing {
  static const xs = 4.0;
  static const sm = 8.0;
  static const md = 12.0;
  static const lg = 16.0;
  static const xl = 24.0;
  static const xxl = 32.0;
}

abstract final class AppRadius {
  static const small = 6.0;
  static const medium = 10.0;
  static const large = 16.0;
}

ThemeData buildTheme(Brightness brightness) {
  final dark = brightness == Brightness.dark;
  final scheme = dark
      ? const ColorScheme.dark(
          primary: AppColors.primaryDark,
          onPrimary: AppColors.backgroundDark,
          surface: AppColors.backgroundDark,
          surfaceContainerHighest: AppColors.cardDark,
          outlineVariant: AppColors.borderDark,
          error: Color(0xFFEF5350),
        )
      : const ColorScheme.light(
          primary: AppColors.primaryLight,
          onPrimary: Colors.white,
          surface: Colors.white,
          onSurface: AppColors.textLight,
          onSurfaceVariant: AppColors.mutedLight,
          surfaceContainerHighest: AppColors.mainColor,
          outlineVariant: AppColors.borderLight,
          error: Color(0xFFC62828),
        );
  return ThemeData(
    colorScheme: scheme,
    scaffoldBackgroundColor: scheme.surface,
    appBarTheme: AppBarTheme(backgroundColor: scheme.surface, scrolledUnderElevation: 0, centerTitle: false),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(48),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.medium)),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(0, 48),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.medium)),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(AppRadius.small)),
    ),
    dividerTheme: DividerThemeData(color: scheme.outlineVariant, space: 1),
  );
}
