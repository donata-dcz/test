import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../data/api.dart';
import '../../data/backend.dart';
import '../../data/controller.dart';
import '../history/history_page.dart';
import '../services/services_page.dart';
import '../settings/settings_page.dart';
import '../workflows/workflows_page.dart';
import 'bottom_bar.dart';

class AreaHome extends StatefulWidget {
  const AreaHome({
    required this.english,
    required this.themeMode,
    required this.serverAddress,
    required this.session,
    required this.repository,
    required this.onLanguageChanged,
    required this.onThemeChanged,
    required this.onServerChanged,
    required this.onSignOut,
    required this.onSessionExpired,
    super.key,
  });

  final bool english;
  final ThemeMode themeMode;
  final String serverAddress;
  final AreaSession session;
  final AreaRepository repository;
  final ValueChanged<bool> onLanguageChanged;
  final ValueChanged<ThemeMode> onThemeChanged;
  final ValueChanged<String> onServerChanged;
  final VoidCallback onSignOut;
  final VoidCallback onSessionExpired;

  @override
  State<AreaHome> createState() => _AreaHomeState();
}

class _AreaHomeState extends State<AreaHome> {
  late final DataController _controller = DataController(
    widget.repository,
    onUnauthorized: widget.onSessionExpired,
  );
  int _index = 0;

  @override
  void initState() {
    super.initState();
    _controller.loadAll();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final en = widget.english;
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: IndexedStack(
          index: _index,
          children: [
            WorkflowsPage(controller: _controller, english: en),
            ServicesPage(controller: _controller, english: en),
            HistoryPage(controller: _controller, english: en),
            SettingsPage(
              english: en,
              session: widget.session,
              themeMode: widget.themeMode,
              serverAddress: widget.serverAddress,
              onLanguageChanged: widget.onLanguageChanged,
              onThemeChanged: widget.onThemeChanged,
              onServerChanged: widget.onServerChanged,
              onSignOut: widget.onSignOut,
            ),
          ],
        ),
      ),
      bottomNavigationBar: AreaBottomBar(
        selectedIndex: _index,
        onSelected: (index) => setState(() => _index = index),
        labels: [
          tr(en, 'Workflows', 'Workflows'),
          tr(en, 'Services', 'Services'),
          tr(en, 'Historique', 'History'),
          tr(en, 'Paramètres', 'Settings'),
        ],
      ),
    );
  }
}
