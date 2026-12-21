import 'package:flutter/material.dart';

import '../../core/format.dart';
import '../../core/i18n.dart';
import '../../core/theme/area_theme.dart';
import '../../core/theme/tokens.dart';
import '../../core/widgets/layout.dart';
import '../../core/widgets/status.dart';
import '../../data/models.dart';

class ExecutionDetailPage extends StatelessWidget {
  const ExecutionDetailPage({
    required this.execution,
    required this.english,
    super.key,
  });

  final Execution execution;
  final bool english;

  String _kind(String kind) => switch (kind.toLowerCase()) {
    'trigger' || 'event' => tr(english, 'Évènement', 'Event'),
    'action' || 'reaction' => tr(english, 'Réaction', 'Reaction'),
    'condition' => tr(english, 'Condition', 'Condition'),
    _ => kind,
  };

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    final textTheme = Theme.of(context).textTheme;
    Widget fact(String label, String value) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: MergeSemantics(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(
              width: 120,
              child: Text(label, style: textTheme.bodySmall),
            ),
            Expanded(child: Text(value, style: textTheme.bodyMedium)),
          ],
        ),
      ),
    );
    return Scaffold(
      appBar: AppBar(title: Text(tr(english, 'Exécution', 'Run'))),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(kPageMargin, 8, kPageMargin, 24),
          children: [
            PageHeading('Run #${shortId(execution.id)}'),
            if (execution.workflowTitle.isNotEmpty) ...[
              const SizedBox(height: 4),
              Text(execution.workflowTitle, style: textTheme.bodyMedium),
            ],
            SectionLabel(tr(english, 'Résultat', 'Result')),
            Align(
              alignment: Alignment.centerLeft,
              child: RunStatusBadge(execution.status, english: english),
            ),
            const SizedBox(height: 12),
            fact(
              tr(english, 'Début', 'Started'),
              formatDateTime(execution.startedAt, english),
            ),
            fact(
              tr(english, 'Durée', 'Duration'),
              formatDuration(execution.durationMs, english),
            ),
            if (execution.event.isNotEmpty)
              fact(tr(english, 'Événement', 'Event'), execution.event),
            if (execution.error != null) ...[
              SectionLabel(tr(english, 'Erreur', 'Error')),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: t.dangerBg,
                  borderRadius: BorderRadius.circular(kRadiusCard),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    ExcludeSemantics(
                      child: Icon(
                        Icons.error_outline,
                        color: t.danger,
                        size: 20,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        execution.error!,
                        style: textTheme.bodyMedium?.copyWith(color: t.danger),
                      ),
                    ),
                  ],
                ),
              ),
            ],
            if (execution.nodes.isNotEmpty) ...[
              SectionLabel(tr(english, 'Nœuds', 'Nodes')),
              AreaCard(
                child: Column(
                  children: [
                    for (var i = 0; i < execution.nodes.length; i++) ...[
                      if (i > 0) const Divider(),
                      MergeSemantics(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 12,
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      execution.nodes[i].service,
                                      style: textTheme.titleSmall,
                                    ),
                                    Text(
                                      _kind(execution.nodes[i].kind),
                                      style: textTheme.bodySmall,
                                    ),
                                  ],
                                ),
                              ),
                              RunStatusBadge(
                                execution.nodes[i].status,
                                english: english,
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
