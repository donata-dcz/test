import 'package:flutter/material.dart';

import '../../core/format.dart';
import '../../core/i18n.dart';
import '../../core/theme/area_theme.dart';
import '../../core/theme/tokens.dart';
import '../../core/widgets/form.dart';
import '../../core/widgets/layout.dart';
import '../../data/api.dart';
import '../auth/server_address_page.dart';

class SettingsPage extends StatelessWidget {
  const SettingsPage({
    required this.english,
    required this.session,
    required this.themeMode,
    required this.serverAddress,
    required this.onLanguageChanged,
    required this.onThemeChanged,
    required this.onServerChanged,
    required this.onSignOut,
    super.key,
  });

  final bool english;
  final AreaSession session;
  final ThemeMode themeMode;
  final String serverAddress;
  final ValueChanged<bool> onLanguageChanged;
  final ValueChanged<ThemeMode> onThemeChanged;
  final ValueChanged<String> onServerChanged;
  final VoidCallback onSignOut;

  Future<void> _confirmSignOut(BuildContext context) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Semantics(
          header: true,
          child: Text(tr(english, 'Se déconnecter ?', 'Sign out?')),
        ),
        content: Text(
          tr(
            english,
            'Vos workflows continuent de s’exécuter sur le serveur.',
            'Your workflows keep running on the server.',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: Text(tr(english, 'Annuler', 'Cancel')),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: Text(tr(english, 'Se déconnecter', 'Sign out')),
          ),
        ],
      ),
    );
    if (confirmed == true) onSignOut();
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final confirmedAt = DateTime.tryParse(
      (session.user['email_confirmed_at'] ?? '').toString(),
    );
    return ListView(
      padding: const EdgeInsets.fromLTRB(kPageMargin, 20, kPageMargin, 24),
      children: [
        // Same height as the other pages, whose title sits next to a 48px
        // refresh button.
        ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 48),
          child: Align(
            alignment: Alignment.centerLeft,
            child: PageHeading(tr(english, 'Paramètres', 'Settings')),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          tr(
            english,
            'Votre compte, la langue de l’interface et l’apparence.',
            'Your account, the interface language and the appearance.',
          ),
          style: textTheme.bodyMedium?.copyWith(
            color: context.tokens.textSecondary,
          ),
        ),
        SectionLabel(tr(english, 'Profil', 'Profile')),
        AreaCard(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                session.displayName.isEmpty
                    ? tr(english, 'Compte', 'Account')
                    : session.displayName,
                style: textTheme.titleMedium,
              ),
              if (session.email.isNotEmpty &&
                  session.email != session.displayName)
                Text(session.email, style: textTheme.bodyMedium),
              if (confirmedAt != null)
                Text(
                  '${tr(english, 'Email confirmé le', 'Email confirmed on')} ${formatDateTime(confirmedAt.toLocal(), english)}',
                  style: textTheme.bodySmall,
                ),
            ],
          ),
        ),
        SectionLabel(tr(english, 'Langue', 'Language')),
        SegmentedButton<bool>(
          showSelectedIcon: false,
          segments: const [
            ButtonSegment(value: false, label: Text('Français')),
            ButtonSegment(value: true, label: Text('English')),
          ],
          selected: {english},
          onSelectionChanged: (value) => onLanguageChanged(value.first),
        ),
        SectionLabel(tr(english, 'Apparence', 'Appearance')),
        SegmentedButton<ThemeMode>(
          showSelectedIcon: false,
          segments: [
            ButtonSegment(
              value: ThemeMode.light,
              label: Text(tr(english, 'Clair', 'Light')),
            ),
            ButtonSegment(
              value: ThemeMode.dark,
              label: Text(tr(english, 'Sombre', 'Dark')),
            ),
            ButtonSegment(
              value: ThemeMode.system,
              label: Text(tr(english, 'Système', 'System')),
            ),
          ],
          selected: {themeMode},
          onSelectionChanged: (value) => onThemeChanged(value.first),
        ),
        SectionLabel(tr(english, 'Serveur', 'Server')),
        AreaCard(
          padding: const EdgeInsets.fromLTRB(16, 12, 8, 12),
          child: Row(
            children: [
              Expanded(child: Text(serverAddress, style: areaMono(context))),
              TextButton(
                onPressed: () => openServerAddressPage(
                  context,
                  english: english,
                  current: serverAddress,
                  onSaved: onServerChanged,
                  backLabel: tr(english, 'Paramètres', 'Settings'),
                  warnSignOut: true,
                ),
                child: Text(tr(english, 'Modifier', 'Change')),
              ),
            ],
          ),
        ),
        const SizedBox(height: 28),
        AreaButton(
          label: tr(english, 'Se déconnecter', 'Sign out'),
          onPressed: () => _confirmSignOut(context),
          secondary: true,
          destructive: true,
          icon: Icons.logout,
        ),
      ],
    );
  }
}
