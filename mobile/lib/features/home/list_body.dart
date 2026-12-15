import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/theme/area_theme.dart';
import '../../core/theme/tokens.dart';
import '../../core/widgets/state.dart';
import '../../data/controller.dart';

Widget buildListBody({
  required bool english,
  required LoadState state,
  required Object? error,
  required bool isEmpty,
  required String emptyMessage,
  required IconData emptyIcon,
  required Future<void> Function() onRefresh,
  required List<Widget> Function() children,
}) {
  if (isEmpty && state == LoadState.loading) {
    return StateMessage.loading(english: english);
  }
  if (isEmpty && state == LoadState.error) {
    return StateMessage(
      english: english,
      message: errorMessage(error ?? const FormatException(), english),
      onRetry: onRefresh,
    );
  }
  if (isEmpty) {
    return StateMessage(
      english: english,
      message: emptyMessage,
      icon: emptyIcon,
    );
  }
  return RefreshIndicator(
    onRefresh: onRefresh,
    child: ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(kPageMargin, 4, kPageMargin, 24),
      children: [
        if (state == LoadState.error)
          InlineNotice(
            message: errorMessage(error ?? const FormatException(), english),
            english: english,
            onRetry: onRefresh,
          ),
        ...children(),
      ],
    ),
  );
}

class InlineNotice extends StatelessWidget {
  const InlineNotice({
    required this.message,
    required this.english,
    required this.onRetry,
    super.key,
  });

  final String message;
  final bool english;
  final Future<void> Function() onRetry;

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.fromLTRB(12, 4, 4, 4),
      decoration: BoxDecoration(
        color: t.warningBg,
        borderRadius: BorderRadius.circular(kRadiusControl),
      ),
      child: Row(
        children: [
          ExcludeSemantics(
            child: Icon(
              Icons.warning_amber_outlined,
              color: t.warning,
              size: 20,
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Semantics(
              liveRegion: true,
              child: Text(
                message,
                style: Theme.of(context).textTheme.bodySmall
                    ?.copyWith(color: t.warning),
              ),
            ),
          ),
          TextButton(
            onPressed: onRetry,
            style: TextButton.styleFrom(foregroundColor: t.warning),
            child: Text(tr(english, 'Réessayer', 'Retry')),
          ),
        ],
      ),
    );
  }
}
