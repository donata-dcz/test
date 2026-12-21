import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/theme/tokens.dart';
import '../../core/validation.dart';

/// Live checklist and strength bar, same rules as the web client.
class PasswordCriteria extends StatelessWidget {
  const PasswordCriteria({
    required this.password,
    required this.english,
    super.key,
  });

  final String password;
  final bool english;

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    final c = passwordCriteria(password);
    final items = [
      (c.length, tr(english, 'Au moins 12 caractères', 'At least 12 characters')),
      (c.digit, tr(english, 'Au moins un chiffre', 'At least one digit')),
      (
        c.special,
        tr(
          english,
          'Au moins un caractère spécial (#, @, !…)',
          'At least one special character (#, @, !…)',
        ),
      ),
    ];
    final met = items.where((item) => item.$1).length;
    final level = password.isEmpty ? 0 : met;
    return Semantics(
      container: true,
      label: tr(english, 'Critères du mot de passe', 'Password criteria'),
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: t.card,
          border: Border.all(color: t.border),
          borderRadius: BorderRadius.circular(6),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ExcludeSemantics(
              child: Row(
                children: [
                  for (var bar = 1; bar <= 3; bar++) ...[
                    if (bar > 1) const SizedBox(width: 4),
                    Expanded(
                      child: Container(
                        height: 4,
                        decoration: BoxDecoration(
                          color: bar <= level ? t.success : t.border,
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 10),
            for (final (ok, label) in items)
              Padding(
                padding: const EdgeInsets.only(bottom: 4),
                child: Semantics(
                  label:
                      '$label, ${ok ? tr(english, 'respecté', 'met') : tr(english, 'non respecté', 'not met')}',
                  excludeSemantics: true,
                  child: Row(
                    children: [
                      Icon(
                        ok ? Icons.check_circle_outline : Icons.cancel_outlined,
                        size: 16,
                        color: ok ? t.success : t.textSecondary,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          label,
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(
                                color: ok ? t.success : t.textSecondary,
                              ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
