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
    page: Color(0xFFFFFFFF),
    card: Color(0xFFFFFFFF),
    text: Color(0xFF1F2328),
    textSecondary: Color(0xFF59636E),
    primary: Color(0xFF0969DA),
    onPrimary: Color(0xFFFFFFFF),
    accentText: Color(0xFF0969DA),
    accentGraphic: Color(0xFF0969DA),
    success: Color(0xFF1A7F37),
    successBg: Color(0xFFDAFBE1),
    danger: Color(0xFFCF222E),
    dangerBg: Color(0xFFFFEBE9),
    warning: Color(0xFF9A6700),
    warningBg: Color(0xFFFFF8C5),
    border: Color(0xFFD0D7DE),
    controlBorder: Color(0xFF8C959F),
  );

  static const dark = AreaTokens(
    page: Color(0xFF0D1117),
    card: Color(0xFF161B22),
    text: Color(0xFFE6EDF3),
    textSecondary: Color(0xFF8B949E),
    primary: Color(0xFF1F6FEB),
    onPrimary: Color(0xFFFFFFFF),
    accentText: Color(0xFF4493F8),
    accentGraphic: Color(0xFF4493F8),
    success: Color(0xFF3FB950),
    successBg: Color(0xFF1A3A26),
    danger: Color(0xFFF85149),
    dangerBg: Color(0xFF301A1C),
    warning: Color(0xFFD29922),
    warningBg: Color(0xFF3B2B13),
    border: Color(0xFF30363D),
    controlBorder: Color(0xFF6E7681),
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
