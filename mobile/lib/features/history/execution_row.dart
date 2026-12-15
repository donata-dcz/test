import 'package:flutter/material.dart';

import '../../core/format.dart';
import '../../core/i18n.dart';
import '../../core/theme/area_theme.dart';
import '../../core/widgets/status.dart';
import '../../data/controller.dart';
import '../../data/models.dart';
import 'execution_detail_page.dart';

class ExecutionRow extends StatelessWidget {
  const ExecutionRow({
    required this.execution,
    required this.english,
    required this.showWorkflow,
    required this.controller,
    super.key,
  });

  final Execution execution;
  final bool english;
  final bool showWorkflow;
  final DataController controller;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final id = '#${shortId(execution.id)}';
    final title = showWorkflow && execution.workflowTitle.isNotEmpty
        ? '$id · ${execution.workflowTitle}'
        : id;
    final meta = [
      formatDateTime(execution.startedAt, english),
      formatDuration(execution.durationMs, english),
    ].join(' · ');
    return Semantics(
      button: true,
      hint: tr(english, 'Ouvre le détail', 'Opens the details'),
      child: InkWell(
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) =>
                ExecutionDetailPage(execution: execution, english: english),
          ),
        ),
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: kMinTarget),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: textTheme.titleSmall),
                      if (execution.event.isNotEmpty)
                        Text(execution.event, style: textTheme.bodyMedium),
                      Text(meta, style: textTheme.bodySmall),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                RunStatusBadge(execution.status, english: english),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
