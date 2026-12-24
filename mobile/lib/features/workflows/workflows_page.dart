import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/theme/area_theme.dart';
import '../../core/widgets/layout.dart';
import '../../core/widgets/state.dart';
import '../../data/controller.dart';
import '../../data/models.dart';
import '../home/list_body.dart';
import '../home/page_header.dart';
import 'workflow_detail_page.dart';
import 'workflow_row.dart';

String plural(
  bool en,
  int n,
  String frOne,
  String frMany,
  String enOne,
  String enMany,
) => n == 1
    ? tr(en, '$n $frOne', '$n $enOne')
    : tr(en, '$n $frMany', '$n $enMany');

enum _Filter { all, active, failed }

class WorkflowsPage extends StatefulWidget {
  const WorkflowsPage({
    required this.controller,
    required this.english,
    super.key,
  });

  final DataController controller;
  final bool english;

  @override
  State<WorkflowsPage> createState() => _WorkflowsPageState();
}

class _WorkflowsPageState extends State<WorkflowsPage> {
  _Filter _filter = _Filter.all;

  DataController get controller => widget.controller;
  bool get english => widget.english;

  bool _matches(Workflow workflow) => switch (_filter) {
    _Filter.all => true,
    _Filter.active => workflow.enabled,
    _Filter.failed => workflow.lastStatus == RunStatus.failed,
  };

  Future<void> _toggle(
    BuildContext context,
    Workflow workflow,
    bool enabled,
  ) async {
    final error = await controller.setWorkflowEnabled(workflow, enabled);
    if (error != null && context.mounted) {
      showAreaMessage(
        context,
        tr(
          english,
          'Impossible de modifier « ${workflow.title} ». ${errorMessage(error, english)}',
          'Could not update “${workflow.title}”. ${errorMessage(error, english)}',
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final all = controller.workflows;
        final workflows = [
          for (final w in all)
            if (_matches(w)) w,
        ];
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            PageHeader(
              title: tr(english, 'Mes workflows', 'My workflows'),
              english: english,
              onRefresh: controller.loadWorkflows,
            ),
            if (all.isNotEmpty)
              Padding(
                padding: const EdgeInsets.fromLTRB(
                  kPageMargin,
                  0,
                  kPageMargin,
                  12,
                ),
                child: SegmentedButton<_Filter>(
                  showSelectedIcon: false,
                  segments: [
                    ButtonSegment(
                      value: _Filter.all,
                      label: Text(tr(english, 'Tous', 'All')),
                    ),
                    ButtonSegment(
                      value: _Filter.active,
                      label: Text(tr(english, 'Actifs', 'Active')),
                    ),
                    ButtonSegment(
                      value: _Filter.failed,
                      label: Text(tr(english, 'En échec', 'Failed')),
                    ),
                  ],
                  selected: {_filter},
                  onSelectionChanged: (value) =>
                      setState(() => _filter = value.first),
                ),
              ),
            Expanded(
              child: buildListBody(
                english: english,
                state: controller.workflowsState,
                error: controller.workflowsError,
                isEmpty: workflows.isEmpty,
                emptyMessage: all.isEmpty
                    ? tr(
                        english,
                        'Aucun workflow pour le moment. Créez-en un depuis le client web.',
                        'No workflows yet. Create one from the web client.',
                      )
                    : tr(
                        english,
                        'Aucun workflow dans ce filtre.',
                        'No workflow matches this filter.',
                      ),
                emptyIcon: Icons.bolt_outlined,
                onRefresh: controller.loadWorkflows,
                children: () => [
                  AreaCard(
                    child: Column(
                      children: [
                        for (var i = 0; i < workflows.length; i++) ...[
                          if (i > 0) const Divider(),
                          WorkflowRow(
                            workflow: workflows[i],
                            english: english,
                            onOpen: () => Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) => WorkflowDetailPage(
                                  controller: controller,
                                  workflowId: workflows[i].id,
                                  english: english,
                                ),
                              ),
                            ),
                            onToggle: (value) =>
                                _toggle(context, workflows[i], value),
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
