import 'package:flutter/material.dart';

import 'tokens.dart';

const _body = 'Inter';
const _heading = 'Newsreader';

const double kRadiusCard = 8;
const double kRadiusControl = 6;
const double kRadiusChip = 4;
const double kRadiusBadge = 5;
const double kRadiusDialog = 12;

const double kPageMargin = 20;

const double kMinTarget = 48;

TextStyle _inter(double size, FontWeight weight, Color color) => TextStyle(
  fontFamily: _body,
  fontSize: size,
  height: 1.5,
  fontWeight: weight,
  fontVariations: [FontVariation.weight(weight.value.toDouble())],
  color: color,
);

TextStyle _newsreader(double size, Color color) => TextStyle(
  fontFamily: _heading,
  fontSize: size,
  height: 1.25,
  fontWeight: FontWeight.w400,
  fontVariations: const [FontVariation('wght', 400)],
  letterSpacing: -0.2,
  color: color,
);

TextStyle areaMono(BuildContext context, {double size = 13}) => TextStyle(
  fontFamily: 'IBMPlexMono',
  fontSize: size,
  height: 1.5,
  color: context.tokens.text,
);

ThemeData areaTheme(Brightness brightness) {
  final t = brightness == Brightness.dark ? AreaTokens.dark : AreaTokens.light;
  final scheme = ColorScheme(
    brightness: brightness,
    primary: t.primary,
    onPrimary: t.onPrimary,
    secondary: t.accentText,
    onSecondary: t.page,
    error: t.danger,
    onError: t.dangerBg,
    surface: t.page,
    onSurface: t.text,
    onSurfaceVariant: t.textSecondary,
    outline: t.controlBorder,
    outlineVariant: t.border,
    surfaceContainerHighest: t.card,
  );

  final textTheme = TextTheme(
    headlineMedium: _newsreader(30, t.text),
    headlineSmall: _newsreader(26, t.text),
    titleLarge: _newsreader(22, t.text),
    titleMedium: _inter(16, FontWeight.w600, t.text),
    titleSmall: _inter(15, FontWeight.w600, t.text),
    bodyLarge: _inter(16, FontWeight.w400, t.text),
    bodyMedium: _inter(15, FontWeight.w400, t.text),
    bodySmall: _inter(13, FontWeight.w400, t.textSecondary),
    labelLarge: _inter(15, FontWeight.w500, t.text),
    labelMedium: _inter(13, FontWeight.w500, t.text),
    labelSmall: _inter(12, FontWeight.w600, t.textSecondary),
  );

  final controlShape = RoundedRectangleBorder(
    borderRadius: BorderRadius.circular(kRadiusControl),
  );
  const minButton = Size(64, kMinTarget);

  OutlineInputBorder inputBorder(Color color, [double width = 1]) =>
      OutlineInputBorder(
        borderRadius: BorderRadius.circular(kRadiusControl),
        borderSide: BorderSide(color: color, width: width),
      );

  return ThemeData(
    useMaterial3: true,
    brightness: brightness,
    colorScheme: scheme,
    fontFamily: _body,
    textTheme: textTheme,
    scaffoldBackgroundColor: t.page,
    canvasColor: t.page,
    dividerColor: t.border,
    extensions: [t],
    dividerTheme: DividerThemeData(color: t.border, thickness: 1, space: 1),
    appBarTheme: AppBarTheme(
      backgroundColor: t.page,
      foregroundColor: t.text,
      elevation: 0,
      scrolledUnderElevation: 0,
      surfaceTintColor: Colors.transparent,
      titleTextStyle: _inter(16, FontWeight.w600, t.text),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: t.card,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
      hintStyle: _inter(15, FontWeight.w400, t.textSecondary),
      errorStyle: _inter(13, FontWeight.w500, t.danger),
      border: inputBorder(t.controlBorder),
      enabledBorder: inputBorder(t.controlBorder),
      focusedBorder: inputBorder(t.accentText, 2),
      errorBorder: inputBorder(t.danger),
      focusedErrorBorder: inputBorder(t.danger, 2),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: t.primary,
        foregroundColor: t.onPrimary,
        minimumSize: minButton,
        shape: controlShape,
        textStyle: _inter(15, FontWeight.w600, t.onPrimary),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: t.text,
        minimumSize: minButton,
        shape: controlShape,
        side: BorderSide(color: t.text),
        textStyle: _inter(15, FontWeight.w600, t.text),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: t.accentText,
        minimumSize: minButton,
        shape: controlShape,
        textStyle: _inter(15, FontWeight.w600, t.accentText),
      ),
    ),
    iconButtonTheme: IconButtonThemeData(
      style: IconButton.styleFrom(
        foregroundColor: t.text,
        minimumSize: const Size(kMinTarget, kMinTarget),
      ),
    ),
    switchTheme: SwitchThemeData(
      thumbColor: WidgetStateProperty.resolveWith(
        (states) => states.contains(WidgetState.selected)
            ? t.onPrimary
            : t.textSecondary,
      ),
      trackColor: WidgetStateProperty.resolveWith(
        (states) => states.contains(WidgetState.selected) ? t.primary : t.card,
      ),
      trackOutlineColor: WidgetStateProperty.resolveWith(
        (states) =>
            states.contains(WidgetState.selected) ? t.primary : t.controlBorder,
      ),
    ),
    segmentedButtonTheme: SegmentedButtonThemeData(
      style: ButtonStyle(
        minimumSize: const WidgetStatePropertyAll(Size(64, kMinTarget)),
        shape: WidgetStatePropertyAll(controlShape),
        side: WidgetStatePropertyAll(BorderSide(color: t.controlBorder)),
        backgroundColor: WidgetStateProperty.resolveWith(
          (states) =>
              states.contains(WidgetState.selected) ? t.primary : t.card,
        ),
        foregroundColor: WidgetStateProperty.resolveWith(
          (states) =>
              states.contains(WidgetState.selected) ? t.onPrimary : t.text,
        ),
        textStyle: WidgetStatePropertyAll(_inter(14, FontWeight.w600, t.text)),
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      height: 68,
      backgroundColor: t.page,
      surfaceTintColor: Colors.transparent,
      indicatorColor: t.accentGraphic.withValues(alpha: 0.28),
      labelTextStyle: WidgetStateProperty.resolveWith(
        (states) => _inter(
          12,
          states.contains(WidgetState.selected)
              ? FontWeight.w600
              : FontWeight.w500,
          states.contains(WidgetState.selected)
              ? t.accentText
              : t.textSecondary,
        ),
      ),
      iconTheme: WidgetStateProperty.resolveWith(
        (states) => IconThemeData(
          color: states.contains(WidgetState.selected)
              ? t.accentText
              : t.textSecondary,
        ),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: t.card,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(kRadiusDialog),
      ),
      titleTextStyle: _newsreader(22, t.text),
      contentTextStyle: _inter(15, FontWeight.w400, t.text),
    ),
    snackBarTheme: SnackBarThemeData(
      backgroundColor: t.text,
      contentTextStyle: _inter(14, FontWeight.w500, t.page),
      actionTextColor: t.page,
      behavior: SnackBarBehavior.floating,
      shape: controlShape,
    ),
    progressIndicatorTheme: ProgressIndicatorThemeData(color: t.accentText),
    listTileTheme: ListTileThemeData(
      textColor: t.text,
      iconColor: t.textSecondary,
      minVerticalPadding: 8,
    ),
  );
}
