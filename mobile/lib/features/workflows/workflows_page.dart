import 'package:flutter/material.dart';

import '../../core/i18n.dart';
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

class WorkflowsPage extends StatelessWidget {
  const WorkflowsPage({
    required this.controller,
    required this.english,
    super.key,
  });

  final DataController controller;
  final bool english;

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
        final workflows = controller.workflows;
        final active = workflows.where((w) => w.enabled).length;
        final subtitle = workflows.isEmpty
            ? null
            : '${plural(english, workflows.length, 'workflow', 'workflows', 'workflow', 'workflows')} · '
                  '${plural(english, active, 'actif', 'actifs', 'active', 'active')}';
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            PageHeader(
              title: tr(english, 'Mes workflows', 'My workflows'),
              english: english,
              onRefresh: controller.loadWorkflows,
              subtitle: subtitle,
            ),
            Expanded(
              child: buildListBody(
                english: english,
                state: controller.workflowsState,
                error: controller.workflowsError,
                isEmpty: workflows.isEmpty,
                emptyMessage: tr(
                  english,
                  'Aucun workflow pour le moment. Créez-en un depuis le client web.',
                  'No workflows yet. Create one from the web client.',
                ),
                emptyIcon: Icons.account_tree_outlined,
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
