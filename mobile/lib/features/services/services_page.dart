import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/open_url.dart';
import '../../core/theme/tokens.dart';
import '../../core/widgets/form.dart';
import '../../core/widgets/layout.dart';
import '../../core/widgets/state.dart';
import '../../data/api.dart';
import '../../data/controller.dart';
import '../../data/models.dart';
import '../home/list_body.dart';
import '../home/page_header.dart';

class ServicesPage extends StatefulWidget {
  const ServicesPage({
    required this.controller,
    required this.english,
    super.key,
  });

  final DataController controller;
  final bool english;

  @override
  State<ServicesPage> createState() => _ServicesPageState();
}

class _ServicesPageState extends State<ServicesPage>
    with WidgetsBindingObserver {
  DataController get controller => widget.controller;
  bool get english => widget.english;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  /// Back from the browser: the person may have just given access.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) controller.loadServices();
  }

  Future<void> _connect(BuildContext context, ServiceConnection service) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(
          tr(english, 'Connecter ${service.name}', 'Connect ${service.name}'),
        ),
        content: Text(
          service.oauth
              ? tr(
                  english,
                  'Vous allez ouvrir la page de ${service.name} dans votre '
                      'navigateur pour donner l’accès. Revenez ensuite dans '
                      'l’application.',
                  'You will open the ${service.name} page in your browser to '
                      'give access. Then come back to the app.',
                )
              : tr(
                  english,
                  'Le serveur ne gère pas encore cette connexion. Un compte de '
                      'démonstration sera enregistré sur cet appareil : vos '
                      'workflows pourront l’utiliser, mais ils ne seront pas '
                      'exécutés.',
                  'The server does not handle this connection yet. A demo '
                      'account will be saved on this device: your workflows '
                      'can use it, but they will not run.',
                ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(tr(english, 'Annuler', 'Cancel')),
          ),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: Text(tr(english, 'Connecter', 'Connect')),
          ),
        ],
      ),
    );
    if (confirmed != true || !context.mounted) return;
    try {
      final url = await controller.connectService(service.id);
      if (url == null || !context.mounted) return;
      if (!await openExternalUrl(url) && context.mounted) {
        showAreaMessage(
          context,
          tr(
            english,
            'Impossible d’ouvrir le navigateur.',
            'The browser could not be opened.',
          ),
        );
      }
    } catch (error) {
      if (!context.mounted) return;
      showAreaMessage(
        context,
        error is AreaApiException && error.statusCode == 503
            ? tr(
                english,
                'Ce serveur n’a pas de clés ${service.name} : voir la '
                    'documentation (GOOGLE_CLIENT_ID).',
                'This server has no ${service.name} keys: see the '
                    'documentation (GOOGLE_CLIENT_ID).',
              )
            : errorMessage(error, english),
      );
    }
  }

  Future<void> _disconnect(
    BuildContext context,
    ServiceConnection service,
  ) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(
          tr(
            english,
            'Déconnecter ${service.name} ?',
            'Disconnect ${service.name}?',
          ),
        ),
        content: Text(
          service.oauth
              ? tr(
                  english,
                  'L’accès sera retiré et les workflows qui utilisent ce '
                      'service seront mis en pause.',
                  'Access will be withdrawn and the workflows that use this '
                      'service will be paused.',
                )
              : tr(
                  english,
                  'Les workflows qui utilisent ce service ne pourront plus '
                      'l’utiliser.',
                  'Workflows that use this service will no longer be able to '
                      'use it.',
                ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(tr(english, 'Annuler', 'Cancel')),
          ),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: Text(tr(english, 'Déconnecter', 'Disconnect')),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await controller.disconnectService(service.id);
    } catch (error) {
      if (context.mounted) {
        showAreaMessage(context, errorMessage(error, english));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final services = controller.services;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            PageHeader(
              title: tr(english, 'Services', 'Services'),
              english: english,
              onRefresh: controller.loadServices,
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
                emptyIcon: Icons.apps_outlined,
                onRefresh: controller.loadServices,
                children: () => [
                  for (final service in services) ...[
                    ServiceCard(
                      service: service,
                      english: english,
                      onToggle: (value) =>
                          controller.setServiceEnabled(service.id, value),
                      onConnect: () => _connect(context, service),
                      onDisconnect: () => _disconnect(context, service),
                    ),
                    const SizedBox(height: 12),
                  ],
                ],
              ),
            ),
          ],
        );
      },
    );
  }
}

String serviceDescription(String id, bool en) => switch (id) {
  'timer' => tr(
    en,
    'Déclenche un workflow à intervalle régulier ou à une date précise.',
    'Starts a workflow at a regular interval or on a given date.',
  ),
  'rss' => tr(
    en,
    'Surveille un flux RSS ou une API JSON publique et déclenche un workflow à chaque nouvel élément.',
    'Watches an RSS feed or a public JSON API and starts a workflow for each new item.',
  ),
  'discord' => tr(
    en,
    'Messages dans les salons et messages privés.',
    'Messages in channels and direct messages.',
  ),
  'github' => tr(
    en,
    'Issues, étoiles et dépôts GitHub.',
    'GitHub issues, stars and repositories.',
  ),
  'google' => tr(en, 'Gmail, Agenda et Drive.', 'Gmail, Calendar and Drive.'),
  'notion' => tr(en, 'Pages et bases Notion.', 'Notion pages and databases.'),
  _ => '',
};

class ServiceCard extends StatelessWidget {
  const ServiceCard({
    required this.service,
    required this.english,
    required this.onToggle,
    required this.onConnect,
    required this.onDisconnect,
    super.key,
  });

  final ServiceConnection service;
  final bool english;
  final ValueChanged<bool> onToggle;
  final VoidCallback onConnect;
  final VoidCallback onDisconnect;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final description = service.detail.isNotEmpty
        ? service.detail
        : serviceDescription(service.id, english);

    final String account;
    if (service.noAccount) {
      account = tr(english, 'Aucun compte requis', 'No account needed');
    } else if (service.expired) {
      account = tr(english, 'Accès expiré', 'Access expired');
    } else if (service.connected) {
      final name = service.account.isEmpty
          ? ''
          : service.account == 'demo'
          ? tr(english, 'démo', 'demo')
          : service.account;
      account =
          '${tr(english, 'Connecté', 'Connected')}${name.isEmpty ? '' : ' : $name'}';
    } else {
      account = tr(english, 'Non connecté', 'Not connected');
    }
    final status = service.usable
        ? '${service.enabled ? tr(english, 'Activé', 'On') : tr(english, 'Désactivé', 'Off')}, $account'
        : account;

    final toggle = service.enabled
        ? AreaButton(
            label: tr(english, 'Désactiver', 'Turn off'),
            secondary: true,
            onPressed: () => onToggle(false),
          )
        : AreaButton(
            label: tr(english, 'Activer', 'Turn on'),
            onPressed: () => onToggle(true),
          );

    final List<Widget> actions;
    if (service.noAccount) {
      actions = [toggle];
    } else if (service.connected && !service.expired) {
      actions = [
        toggle,
        if (service.account == 'demo' || service.oauth)
          AreaButton(
            label: tr(english, 'Déconnecter', 'Disconnect'),
            secondary: true,
            destructive: true,
            onPressed: onDisconnect,
          ),
      ];
    } else {
      actions = [
        AreaButton(
          label: service.expired
              ? tr(english, 'Reconnecter', 'Reconnect')
              : tr(english, 'Connecter', 'Connect'),
          onPressed: onConnect,
        ),
      ];
    }

    return AreaCard(
      padding: const EdgeInsets.all(16),
      child: MergeSemantics(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Semantics(
              header: true,
              child: Text(service.name, style: textTheme.titleMedium),
            ),
            if (description.isNotEmpty) ...[
              const SizedBox(height: 4),
              Text(description, style: textTheme.bodyMedium),
            ],
            const SizedBox(height: 8),
            Text(
              status,
              style: textTheme.bodySmall?.copyWith(
                color: service.expired
                    ? context.tokens.warning
                    : textTheme.bodySmall?.color,
              ),
            ),
            const SizedBox(height: 12),
            Wrap(spacing: 8, runSpacing: 8, children: actions),
          ],
        ),
      ),
    );
  }
}
