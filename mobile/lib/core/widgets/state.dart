import 'package:flutter/material.dart';

import '../i18n.dart';
import '../theme/tokens.dart';
import 'form.dart';

class StateMessage extends StatelessWidget {
  const StateMessage.loading({required this.english, super.key})
    : message = null,
      onRetry = null,
      icon = null,
      loading = true;

  const StateMessage({
    required this.english,
    required this.message,
    this.onRetry,
    this.icon = Icons.error_outline,
    super.key,
  }) : loading = false;

  final bool english;
  final String? message;
  final VoidCallback? onRetry;
  final IconData? icon;
  final bool loading;

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: loading
            ? Semantics(
                liveRegion: true,
                label: tr(english, 'Chargement', 'Loading'),
                child: const CircularProgressIndicator(),
              )
            : Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  ExcludeSemantics(
                    child: Icon(icon, size: 32, color: t.textSecondary),
                  ),
                  const SizedBox(height: 12),
                  Semantics(
                    liveRegion: true,
                    child: Text(
                      message ?? '',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ),
                  if (onRetry != null) ...[
                    const SizedBox(height: 16),
                    AreaButton(
                      label: tr(english, 'Réessayer', 'Try again'),
                      onPressed: onRetry,
                      secondary: true,
                      icon: Icons.refresh,
                    ),
                  ],
                ],
              ),
      ),
    );
  }
}

void showAreaMessage(BuildContext context, String message) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(message)));
}
