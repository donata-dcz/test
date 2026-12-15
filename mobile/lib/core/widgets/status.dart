import 'package:flutter/material.dart';

import '../../data/models.dart';
import '../i18n.dart';
import '../theme/area_theme.dart';
import '../theme/tokens.dart';

enum BadgeKind { success, danger, warning, neutral }

class StatusBadge extends StatelessWidget {
  const StatusBadge({
    required this.kind,
    required this.label,
    this.icon,
    super.key,
  });

  final BadgeKind kind;
  final String label;
  final IconData? icon;

  static IconData defaultIcon(BadgeKind kind) => switch (kind) {
    BadgeKind.success => Icons.check_circle_outline,
    BadgeKind.danger => Icons.error_outline,
    BadgeKind.warning => Icons.warning_amber_outlined,
    BadgeKind.neutral => Icons.remove_circle_outline,
  };

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    final (fg, bg) = switch (kind) {
      BadgeKind.success => (t.success, t.successBg),
      BadgeKind.danger => (t.danger, t.dangerBg),
      BadgeKind.warning => (t.warning, t.warningBg),
      BadgeKind.neutral => (t.textSecondary, t.page),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        border: kind == BadgeKind.neutral ? Border.all(color: t.border) : null,
        borderRadius: BorderRadius.circular(kRadiusBadge),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          ExcludeSemantics(
            child: Icon(icon ?? defaultIcon(kind), size: 14, color: fg),
          ),
          const SizedBox(width: 5),
          Flexible(
            child: Text(
              label,
              style: Theme.of(context).textTheme.labelMedium
                  ?.copyWith(color: fg, height: 1.3),
            ),
          ),
        ],
      ),
    );
  }
}

BadgeKind badgeKindFor(RunStatus status) => switch (status) {
  RunStatus.success => BadgeKind.success,
  RunStatus.failed => BadgeKind.danger,
  RunStatus.running => BadgeKind.warning,
  RunStatus.skipped ||
  RunStatus.inactive ||
  RunStatus.notRun ||
  RunStatus.unknown => BadgeKind.neutral,
};

String statusLabel(RunStatus status, bool en) => switch (status) {
  RunStatus.success => tr(en, 'Réussi', 'Succeeded'),
  RunStatus.failed => tr(en, 'Échec', 'Failed'),
  RunStatus.skipped => tr(en, 'Ignoré', 'Skipped'),
  RunStatus.running => tr(en, 'En cours', 'Running'),
  RunStatus.inactive => tr(en, 'Inactif', 'Inactive'),
  RunStatus.notRun => tr(en, 'Jamais lancé', 'Never run'),
  RunStatus.unknown => tr(en, 'Inconnu', 'Unknown'),
};

IconData statusIcon(RunStatus status) => switch (status) {
  RunStatus.success => Icons.check_circle_outline,
  RunStatus.failed => Icons.error_outline,
  RunStatus.running => Icons.sync,
  RunStatus.skipped => Icons.skip_next_outlined,
  RunStatus.inactive => Icons.pause_circle_outline,
  RunStatus.notRun => Icons.radio_button_unchecked,
  RunStatus.unknown => Icons.help_outline,
};

class RunStatusBadge extends StatelessWidget {
  const RunStatusBadge(this.status, {required this.english, super.key});

  final RunStatus status;
  final bool english;

  @override
  Widget build(BuildContext context) => StatusBadge(
    kind: badgeKindFor(status),
    label: statusLabel(status, english),
    icon: statusIcon(status),
  );
}

class ServiceTag extends StatelessWidget {
  const ServiceTag(this.name, {super.key});

  final String name;

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        border: Border.all(color: t.border),
        borderRadius: BorderRadius.circular(kRadiusChip),
      ),
      child: Text(
        name,
        style: Theme.of(context).textTheme.labelMedium?.copyWith(height: 1.3),
      ),
    );
  }
}

class ServiceChain extends StatelessWidget {
  const ServiceChain(this.services, {super.key});

  final List<String> services;

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    return Semantics(
      label: services.join(', '),
      excludeSemantics: true,
      child: Wrap(
        spacing: 6,
        runSpacing: 6,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          for (var i = 0; i < services.length; i++) ...[
            if (i > 0)
              Icon(Icons.arrow_forward, size: 14, color: t.textSecondary),
            ServiceTag(services[i]),
          ],
        ],
      ),
    );
  }
}
