import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/theme/area_theme.dart';
import '../../core/theme/tokens.dart';
import '../../core/widgets/layout.dart';
import '../../core/widgets/state.dart';
import '../../data/controller.dart';
import '../history/execution_row.dart';

class WorkflowDetailPage extends StatelessWidget {
  const WorkflowDetailPage({
    required this.controller,
    required this.workflowId,
    required this.english,
    super.key,
  });

  final DataController controller;
  final String workflowId;
  final bool english;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final matches = controller.workflows.where((w) => w.id == workflowId);
        if (matches.isEmpty) {
          return Scaffold(
            appBar: AppBar(),
            body: StateMessage(
              english: english,
              message: tr(
                english,
                'Ce workflow n’existe plus.',
                'This workflow no longer exists.',
              ),
            ),
          );
        }
        final workflow = matches.first;
        final runs = controller.executionsOf(workflow.id);
        final textTheme = Theme.of(context).textTheme;
        return Scaffold(
          appBar: AppBar(
            title: Text(tr(english, 'Mes workflows', 'My workflows')),
          ),
          body: SafeArea(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(
                kPageMargin,
                8,
                kPageMargin,
                24,
              ),
              children: [
                PageHeading(workflow.title),
                if (workflow.description.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(workflow.description, style: textTheme.bodyMedium),
                ],
                const SizedBox(height: 16),
                AreaCard(
                  child: SwitchListTile(
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 4,
                    ),
                    title: Text(
                      workflow.enabled
                          ? tr(english, 'Workflow actif', 'Workflow enabled')
                          : tr(english, 'Workflow en pause', 'Workflow paused'),
                      style: textTheme.titleSmall,
                    ),
                    subtitle: Text(
                      workflow.enabled
                          ? tr(
                              english,
                              'Les événements sont surveillés.',
                              'Events are being watched.',
                            )
                          : tr(
                              english,
                              'Aucun événement n’est surveillé.',
                              'No events are being watched.',
                            ),
                    ),
                    value: workflow.enabled,
                    onChanged: (value) async {
                      final error = await controller.setWorkflowEnabled(
                        workflow,
                        value,
                      );
                      if (error != null && context.mounted) {
                        showAreaMessage(context, errorMessage(error, english));
                      }
                    },
                  ),
                ),
                if (workflow.services.isNotEmpty) ...[
                  SectionLabel(
                    tr(
                      english,
                      'Structure (lecture seule)',
                      'Structure (read only)',
                    ),
                  ),
                  AreaCard(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      children: [
                        for (var i = 0; i < workflow.services.length; i++)
                          _StructureStep(
                            marker: i == 0 ? 'A' : '$i',
                            role: i == 0
                                ? tr(english, 'Déclencheur', 'Trigger')
                                : tr(english, 'Réaction', 'Reaction'),
                            service: workflow.services[i],
                            last: i == workflow.services.length - 1,
                          ),
                      ],
                    ),
                  ),
                ],
                SectionLabel(
                  tr(english, 'Dernières exécutions', 'Latest runs'),
                ),
                if (runs.isEmpty)
                  Text(
                    tr(
                      english,
                      'Aucune exécution enregistrée.',
                      'No runs recorded.',
                    ),
                    style: textTheme.bodyMedium,
                  )
                else
                  AreaCard(
                    child: Column(
                      children: [
                        for (var i = 0; i < runs.length; i++) ...[
                          if (i > 0) const Divider(),
                          ExecutionRow(
                            execution: runs[i],
                            english: english,
                            showWorkflow: false,
                            controller: controller,
                          ),
                        ],
                      ],
                    ),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _StructureStep extends StatelessWidget {
  const _StructureStep({
    required this.marker,
    required this.role,
    required this.service,
    required this.last,
  });

  final String marker;
  final String role;
  final String service;
  final bool last;

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    final textTheme = Theme.of(context).textTheme;
    return MergeSemantics(
      child: Padding(
        padding: EdgeInsets.only(bottom: last ? 0 : 12),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ExcludeSemantics(
              child: Container(
                width: 26,
                height: 26,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  border: Border.all(color: t.accentGraphic),
                  borderRadius: BorderRadius.circular(kRadiusControl),
                ),
                child: Text(
                  marker,
                  style: areaMono(context).copyWith(color: t.accentText),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(role, style: textTheme.titleSmall),
                  Text(service, style: textTheme.bodySmall),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
