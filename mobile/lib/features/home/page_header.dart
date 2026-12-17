import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/theme/area_theme.dart';
import '../../core/theme/tokens.dart';
import '../../core/widgets/layout.dart';

class PageHeader extends StatelessWidget {
  const PageHeader({
    required this.title,
    required this.english,
    this.onRefresh,
    this.subtitle,
    this.eyebrow,
    super.key,
  });

  final String title;
  final bool english;
  final VoidCallback? onRefresh;
  final String? subtitle;
  final String? eyebrow;

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    return Padding(
      padding: const EdgeInsets.fromLTRB(kPageMargin, 20, kPageMargin - 8, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (eyebrow != null) Eyebrow(eyebrow!),
          PageHeading(
            title,
            trailing: onRefresh == null
                ? null
                : IconButton(
                    tooltip: tr(english, 'Actualiser', 'Refresh'),
                    icon: const Icon(Icons.refresh_rounded),
                    onPressed: onRefresh,
                  ),
          ),
          if (subtitle != null) ...[
            const SizedBox(height: 5),
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: Text(
                subtitle!,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: t.textSecondary,
                  height: 1.45,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
