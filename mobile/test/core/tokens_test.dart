import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/core/format.dart';
import 'package:mobile/core/theme/tokens.dart';

void main() {
  group('charter colours keep WCAG AA contrast', () {
    for (final entry in {
      'light': AreaTokens.light,
      'dark': AreaTokens.dark,
    }.entries) {
      test('${entry.key}: text pairs reach 4.5:1', () {
        for (final (name, foreground, background) in entry.value.textPairs) {
          expect(
            contrastRatio(foreground, background),
            greaterThanOrEqualTo(4.5),
            reason: '$name in ${entry.key} theme',
          );
        }
      });

      test('${entry.key}: control borders and graphics reach 3:1', () {
        for (final (name, foreground, background) in entry.value.graphicPairs) {
          expect(
            contrastRatio(foreground, background),
            greaterThanOrEqualTo(3.0),
            reason: '$name in ${entry.key} theme',
          );
        }
      });
    }
  });

  group('formatting', () {
    final now = DateTime(2026, 12, 10, 15, 0);

    test('relative time in both languages', () {
      expect(
        formatWhen(now.subtract(const Duration(minutes: 14)), true, now: now),
        '14 min ago',
      );
      expect(
        formatWhen(now.subtract(const Duration(minutes: 14)), false, now: now),
        'Il y a 14 min',
      );
      expect(
        formatWhen(now.subtract(const Duration(hours: 3)), true, now: now),
        '3 h ago',
      );
      expect(formatWhen(null, true, now: now), 'Never');
    });

    test('older dates fall back to an absolute date', () {
      expect(
        formatWhen(DateTime(2026, 12, 1, 9, 5), true, now: now),
        '1 Dec 09:05',
      );
      expect(
        formatWhen(DateTime(2026, 12, 1, 9, 5), false, now: now),
        '1 déc. 09:05',
      );
    });

    test('durations use the local decimal separator', () {
      expect(formatDuration(850, true), '850 ms');
      expect(formatDuration(1200, true), '1.2 s');
      expect(formatDuration(1200, false), '1,2 s');
      expect(formatDuration(null, true), '–');
    });
  });
}
