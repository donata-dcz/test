import 'package:flutter/material.dart';

@immutable
class AreaTokens extends ThemeExtension<AreaTokens> {
  const AreaTokens({
    required this.page,
    required this.card,
    required this.text,
    required this.textSecondary,
    required this.primary,
    required this.onPrimary,
    required this.accentText,
    required this.accentGraphic,
    required this.success,
    required this.successBg,
    required this.danger,
    required this.dangerBg,
    required this.warning,
    required this.warningBg,
    required this.border,
    required this.controlBorder,
  });

  final Color page;
  final Color card;
  final Color text;
  final Color textSecondary;
  final Color primary;
  final Color onPrimary;
  final Color accentText;
  final Color accentGraphic;
  final Color success;
  final Color successBg;
  final Color danger;
  final Color dangerBg;
  final Color warning;
  final Color warningBg;
  final Color border;
  final Color controlBorder;

  static const light = AreaTokens(
    page: Color(0xFFF7F4EE),
    card: Color(0xFFFFFFFF),
    text: Color(0xFF14130F),
    textSecondary: Color(0xFF4F4A41),
    primary: Color(0xFF14130F),
    onPrimary: Color(0xFFF7F4EE),
    accentText: Color(0xFF7A5C12),
    accentGraphic: Color(0xFFA88332),
    success: Color(0xFF2F6B4F),
    successBg: Color(0xFFE3EEE7),
    danger: Color(0xFF9B2C2C),
    dangerBg: Color(0xFFF6E6E3),
    warning: Color(0xFF8A5A0B),
    warningBg: Color(0xFFF5EAD3),
    border: Color(0xFFDBD5C8),
    controlBorder: Color(0xFF857E6E),
  );

  static const dark = AreaTokens(
    page: Color(0xFF14130F),
    card: Color(0xFF1D1B16),
    text: Color(0xFFF3EFE6),
    textSecondary: Color(0xFFC4BEB0),
    primary: Color(0xFFF3EFE6),
    onPrimary: Color(0xFF14130F),
    accentText: Color(0xFFD4B26A),
    accentGraphic: Color(0xFFC9A45C),
    success: Color(0xFF6FBF97),
    successBg: Color(0xFF1C3227),
    danger: Color(0xFFF08A82),
    dangerBg: Color(0xFF3A201D),
    warning: Color(0xFFE0B25C),
    warningBg: Color(0xFF342916),
    border: Color(0xFF38342C),
    controlBorder: Color(0xFF8C8678),
  );

  List<(String, Color, Color)> get textPairs => [
    ('text on page', text, page),
    ('text on card', text, card),
    ('secondary on page', textSecondary, page),
    ('secondary on card', textSecondary, card),
    ('accent text on page', accentText, page),
    ('accent text on card', accentText, card),
    ('on-primary on primary', onPrimary, primary),
    ('success badge', success, successBg),
    ('danger badge', danger, dangerBg),
    ('warning badge', warning, warningBg),
    ('danger on page', danger, page),
    ('danger on card', danger, card),
  ];

  List<(String, Color, Color)> get graphicPairs => [
    ('accent graphic on page', accentGraphic, page),
    ('control border on page', controlBorder, page),
    ('control border on card', controlBorder, card),
  ];

  @override
  AreaTokens copyWith() => this;

  @override
  AreaTokens lerp(ThemeExtension<AreaTokens>? other, double t) =>
      other is AreaTokens && t >= 0.5 ? other : this;
}

extension AreaThemeContext on BuildContext {
  AreaTokens get tokens => Theme.of(this).extension<AreaTokens>()!;
}

double contrastRatio(Color a, Color b) {
  final la = a.computeLuminance();
  final lb = b.computeLuminance();
  final hi = la > lb ? la : lb;
  final lo = la > lb ? lb : la;
  return (hi + 0.05) / (lo + 0.05);
}
