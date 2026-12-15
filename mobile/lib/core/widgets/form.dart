import 'package:flutter/material.dart';

import '../theme/tokens.dart';

class LabeledField extends StatelessWidget {
  const LabeledField({required this.label, required this.child, super.key});

  final String label;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return MergeSemantics(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(bottom: 6),
            child: Text(label, style: Theme.of(context).textTheme.labelMedium),
          ),
          child,
        ],
      ),
    );
  }
}

class AreaButton extends StatelessWidget {
  const AreaButton({
    required this.label,
    required this.onPressed,
    this.busy = false,
    this.secondary = false,
    this.destructive = false,
    this.icon,
    super.key,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool busy;
  final bool secondary;
  final bool destructive;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    final child = busy
        ? SizedBox(
            width: 20,
            height: 20,
            child: CircularProgressIndicator(
              strokeWidth: 2.5,
              color: secondary ? t.text : t.onPrimary,
              semanticsLabel: label,
            ),
          )
        : Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icon != null) ...[
                Icon(icon, size: 18),
                const SizedBox(width: 8),
              ],
              Flexible(child: Text(label, textAlign: TextAlign.center)),
            ],
          );
    final action = busy ? null : onPressed;
    if (secondary) {
      return OutlinedButton(
        onPressed: action,
        style: destructive
            ? OutlinedButton.styleFrom(
                foregroundColor: t.danger,
                side: BorderSide(color: t.danger),
              )
            : null,
        child: child,
      );
    }
    return FilledButton(onPressed: action, child: child);
  }
}
