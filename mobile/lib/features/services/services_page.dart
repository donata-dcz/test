import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/theme/area_theme.dart';
import '../../core/widgets/layout.dart';
import '../../core/widgets/status.dart';
import '../../data/controller.dart';
import '../../data/models.dart';
import '../home/list_body.dart';
import '../home/page_header.dart';

class ServicesPage extends StatelessWidget {
  const ServicesPage({
    required this.controller,
    required this.english,
    super.key,
  });

  final DataController controller;
  final bool english;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final services = controller.services;
        final connected = services
            .where((s) => s.connected && !s.expired)
            .length;
        final toReconnect = services.where((s) => s.expired).length;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            PageHeader(
              title: tr(english, 'Services', 'Services'),
              eyebrow: 'Services',
              english: english,
              onRefresh: controller.loadServices,
              subtitle: services.isEmpty
                  ? null
                  : toReconnect > 0
                  ? tr(
                      english,
                      '$connected actifs, $toReconnect à reconnecter',
                      '$connected active, $toReconnect to reconnect',
                    )
                  : tr(
                      english,
                      '$connected sur ${services.length} connectés',
                      '$connected of ${services.length} connected',
                    ),
            ),
            Expanded(
              child: buildListBody(
                english: english,
                state: controller.servicesState,
                error: controller.servicesError,
                isEmpty: services.isEmpty,
                emptyMessage: tr(
                  english,
                  'Aucun service disponible.',
                  'No services available.',
                ),
                emptyIcon: Icons.hub_outlined,
                onRefresh: controller.loadServices,
                children: () => [
                  AreaCard(
                    child: Column(
                      children: [
                        for (var i = 0; i < services.length; i++) ...[
                          if (i > 0) const Divider(),
                          ServiceRow(service: services[i], english: english),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    tr(
                      english,
                      'Pour connecter ou renouveler un service, utilisez le client web.',
                      'To connect or renew a service, use the web client.',
                    ),
                    style: Theme.of(context).textTheme.bodySmall,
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

class ServiceRow extends StatelessWidget {
  const ServiceRow({required this.service, required this.english, super.key});

  final ServiceConnection service;
  final bool english;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final (kind, label, icon) = service.expired
        ? (
            BadgeKind.warning,
            tr(english, 'Accès expiré', 'Access expired'),
            Icons.warning_amber_outlined,
          )
        : service.connected
        ? (
            BadgeKind.success,
            tr(english, 'Connecté', 'Connected'),
            Icons.check_circle_outline,
          )
        : (
            BadgeKind.neutral,
            tr(english, 'Non connecté', 'Not connected'),
            Icons.link_off,
          );
    return MergeSemantics(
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
                    Text(service.name, style: textTheme.titleSmall),
                    if (service.detail.isNotEmpty)
                      Text(service.detail, style: textTheme.bodySmall),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              StatusBadge(kind: kind, label: label, icon: icon),
            ],
          ),
        ),
      ),
    );
  }
}
