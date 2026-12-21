import 'package:flutter/material.dart';

import '../../core/format.dart';
import '../../core/i18n.dart';
import '../../core/theme/area_theme.dart';
import '../../core/widgets/status.dart';
import '../../data/models.dart';

class WorkflowRow extends StatelessWidget {
  const WorkflowRow({
    required this.workflow,
    required this.english,
    required this.onOpen,
    required this.onToggle,
    super.key,
  });

  final Workflow workflow;
  final bool english;
  final VoidCallback onOpen;
  final ValueChanged<bool> onToggle;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final status = workflow.enabled ? workflow.lastStatus : RunStatus.inactive;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Expanded(
          child: Semantics(
            button: true,
            hint: tr(english, 'Ouvre le détail', 'Opens the details'),
            child: InkWell(
              onTap: onOpen,
              child: ConstrainedBox(
                constraints: const BoxConstraints(minHeight: kMinTarget),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 14, 8, 14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(workflow.title, style: textTheme.titleMedium),
                      if (workflow.description.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        Text(workflow.description, style: textTheme.bodySmall),
                      ],
                      if (workflow.services.isNotEmpty) ...[
                        const SizedBox(height: 8),
                        ServiceChain(workflow.services),
                      ],
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        runSpacing: 4,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          RunStatusBadge(status, english: english),
                          Text(
                            formatWhen(workflow.lastRun, english),
                            style: textTheme.bodySmall,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.only(right: 8),
          child: Semantics(
            label: workflow.enabled
                ? tr(
                    english,
                    'Désactiver ${workflow.title}',
                    'Disable ${workflow.title}',
                  )
                : tr(
                    english,
                    'Activer ${workflow.title}',
                    'Enable ${workflow.title}',
                  ),
            child: Switch(value: workflow.enabled, onChanged: onToggle),
          ),
        ),
      ],
    );
  }
}
