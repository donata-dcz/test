import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/theme/area_theme.dart';
import '../../core/widgets/layout.dart';
import '../../data/controller.dart';
import '../../data/models.dart';
import '../home/list_body.dart';
import '../home/page_header.dart';
import 'execution_row.dart';

class HistoryPage extends StatefulWidget {
  const HistoryPage({
    required this.controller,
    required this.english,
    super.key,
  });

  final DataController controller;
  final bool english;

  @override
  State<HistoryPage> createState() => _HistoryPageState();
}

class _HistoryPageState extends State<HistoryPage> {
  bool _failuresOnly = false;

  @override
  Widget build(BuildContext context) {
    final en = widget.english;
    final controller = widget.controller;
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final all = controller.executions;
        final shown = _failuresOnly
            ? all.where((e) => e.status == RunStatus.failed).toList()
            : all;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            PageHeader(
              title: tr(en, 'Historique', 'History'),
              eyebrow: tr(en, 'Historique', 'History'),
              english: en,
              onRefresh: controller.loadExecutions,
              subtitle: tr(
                en,
                'Chaque exécution de vos workflows, conservée 30 jours.',
                'Every run of your workflows, kept for 30 days.',
              ),
            ),
            if (all.isNotEmpty)
              Padding(
                padding: const EdgeInsets.fromLTRB(
                  kPageMargin,
                  4,
                  kPageMargin,
                  8,
                ),
                child: SegmentedButton<bool>(
                  showSelectedIcon: false,
                  segments: [
                    ButtonSegment(
                      value: false,
                      label: Text(tr(en, 'Toutes', 'All')),
                    ),
                    ButtonSegment(
                      value: true,
                      label: Text(tr(en, 'Échecs', 'Failures')),
                    ),
                  ],
                  selected: {_failuresOnly},
                  onSelectionChanged: (value) =>
                      setState(() => _failuresOnly = value.first),
                ),
              ),
            Expanded(
              child: buildListBody(
                english: en,
                state: controller.executionsState,
                error: controller.executionsError,
                isEmpty: shown.isEmpty,
                emptyMessage: all.isEmpty
                    ? tr(en, 'Aucune exécution pour le moment.', 'No runs yet.')
                    : tr(
                        en,
                        'Aucun échec. Tout fonctionne.',
                        'No failures. Everything works.',
                      ),
                emptyIcon: Icons.history,
                onRefresh: controller.loadExecutions,
                children: () => [
                  AreaCard(
                    child: Column(
                      children: [
                        for (var i = 0; i < shown.length; i++) ...[
                          if (i > 0) const Divider(),
                          ExecutionRow(
                            execution: shown[i],
                            english: en,
                            showWorkflow: true,
                            controller: controller,
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        );
      },
    );
  }
}
