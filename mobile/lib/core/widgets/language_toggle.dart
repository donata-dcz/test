import 'package:flutter/material.dart';

import '../i18n.dart';
import '../theme/tokens.dart';

/// FR | EN switch, same look as the one of the web client.
class LanguageToggle extends StatelessWidget {
  const LanguageToggle({
    required this.english,
    required this.onChanged,
    super.key,
  });

  final bool english;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    Widget option(String label, String name, bool value) {
      final selected = english == value;
      return Semantics(
        button: true,
        selected: selected,
        label: name,
        excludeSemantics: true,
        child: InkWell(
          borderRadius: BorderRadius.circular(999),
          onTap: selected ? null : () => onChanged(value),
          child: Container(
            constraints: const BoxConstraints(minWidth: 44, minHeight: 36),
            alignment: Alignment.center,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(
              color: selected ? t.card : Colors.transparent,
              border: Border.all(
                color: selected ? t.border : Colors.transparent,
              ),
              borderRadius: BorderRadius.circular(999),
            ),
            child: Text(
              label,
              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
                color: selected ? t.text : t.textSecondary,
              ),
            ),
          ),
        ),
      );
    }

    return Semantics(
      container: true,
      label: tr(english, 'Langue', 'Language'),
      child: Container(
        padding: const EdgeInsets.all(3),
        decoration: BoxDecoration(
          color: t.page,
          border: Border.all(color: t.border),
          borderRadius: BorderRadius.circular(999),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            option('FR', 'Français', false),
            option('EN', 'English', true),
          ],
        ),
      ),
    );
  }
}
