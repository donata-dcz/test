import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import '../core/i18n.dart';
import '../core/theme/area_theme.dart';
import '../data/api.dart';
import '../data/backend.dart';
import '../data/preferences.dart';
import '../features/auth/auth_flow.dart';
import '../features/home/area_home.dart';
import 'splash.dart';

class AreaApp extends StatefulWidget {
  const AreaApp({
    super.key,
    this.backendFactory = ApiBackend.create,
    this.splashDuration = const Duration(seconds: 3),
  });

  final BackendFactory backendFactory;

  /// Minimum time the logo is shown while the app starts.
  final Duration splashDuration;

  @override
  State<AreaApp> createState() => _AreaAppState();
}

class _AreaAppState extends State<AreaApp> {
  final _messengerKey = GlobalKey<ScaffoldMessengerState>();

  ThemeMode _themeMode = ThemeMode.system;
  late bool _english = _deviceLanguageIsEnglish();
  AreaSession? _session;
  bool _sessionChanged = false;
  bool _ready = false;
  bool _showSplash = true;

  String _serverAddress = kDebugMode ? 'http://10.0.2.2:8080' : '';
  late AreaBackend _backend = widget.backendFactory(_serverAddress, null);

  static bool _deviceLanguageIsEnglish() =>
      WidgetsBinding.instance.platformDispatcher.locale.languageCode != 'fr';

  @override
  void initState() {
    super.initState();
    _restorePreferences();
  }

  Future<void> _restorePreferences() async {
    final minimum = Future<void>.delayed(widget.splashDuration);
    final serverAddress = await MobilePreferences.readServerAddress();
    final language = await MobilePreferences.readLanguage();
    final theme = await MobilePreferences.readTheme();
    final rawSession = await MobilePreferences.readSession();

    await minimum;

    if (!mounted) return;

    setState(() {
      _ready = true;

      if (serverAddress != null && serverAddress.isNotEmpty) {
        _serverAddress = serverAddress;
      }

      if (language != null) _english = language == 'en';

      _themeMode = switch (theme) {
        'light' => ThemeMode.light,
        'dark' => ThemeMode.dark,
        _ => ThemeMode.system,
      };

      if (!_sessionChanged && rawSession != null && rawSession.isNotEmpty) {
        _session = AreaSession.fromJsonString(rawSession);
      }

      _backend = widget.backendFactory(_serverAddress, _session);
    });
  }

  void _finishSplash() {
    if (!mounted) return;
    setState(() => _showSplash = false);
  }

  Future<void> _setServerAddress(String address) async {
    _sessionChanged = true;
    final previous = _backend;

    setState(() {
      _serverAddress = address;
      _session = null;
      _backend = widget.backendFactory(address, null);
    });

    unawaited(previous.logout());
    await MobilePreferences.writeServerAddress(address);
    await MobilePreferences.clearSession();
  }

  Future<void> _setLanguage(bool english) async {
    setState(() => _english = english);
    await MobilePreferences.writeLanguage(english);
  }

  Future<void> _setTheme(ThemeMode themeMode) async {
    setState(() => _themeMode = themeMode);

    await MobilePreferences.writeTheme(switch (themeMode) {
      ThemeMode.light => 'light',
      ThemeMode.dark => 'dark',
      ThemeMode.system => 'system',
    });
  }

  Future<void> _signIn(AreaSession session) async {
    _sessionChanged = true;

    setState(() {
      _session = session;
      _backend = widget.backendFactory(_serverAddress, session);
    });

    await MobilePreferences.writeSession(session.toJsonString());
  }

  Future<void> _signOut({bool expired = false}) async {
    _sessionChanged = true;
    final previous = _backend;

    setState(() {
      _session = null;
      _backend = widget.backendFactory(_serverAddress, null);
    });

    unawaited(previous.logout());
    await MobilePreferences.clearSession();

    if (expired) {
      final english = _english;

      WidgetsBinding.instance.addPostFrameCallback((_) {
        _messengerKey.currentState?.showSnackBar(
          SnackBar(
            content: Text(
              tr(
                english,
                'Session expirée. Reconnectez-vous.',
                'Session expired. Sign in again.',
              ),
            ),
          ),
        );
      });
    }
  }

  Widget _buildDestination() {
    final session = _session;

    final destination = session != null
        ? AreaHome(
            key: const ValueKey('area-home'),
            english: _english,
            themeMode: _themeMode,
            serverAddress: _serverAddress,
            session: session,
            repository: _backend.repository,
            onLanguageChanged: _setLanguage,
            onThemeChanged: _setTheme,
            onServerChanged: _setServerAddress,
            onSignOut: _signOut,
            onSessionExpired: () => _signOut(expired: true),
          )
        : AuthFlow(
            key: const ValueKey('auth-flow'),
            english: _english,
            serverAddress: _serverAddress,
            backend: _backend,
            onLanguageChanged: _setLanguage,
            onServerChanged: _setServerAddress,
            onAuthenticated: _signIn,
          );

    return TweenAnimationBuilder<double>(
      tween: Tween<double>(begin: 0, end: 1),
      duration: const Duration(milliseconds: 600),
      curve: Curves.easeInOut,
      builder: (context, opacity, child) {
        return Opacity(
          opacity: opacity,
          child: child,
        );
      },
      child: destination,
    );
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'AREA',
      debugShowCheckedModeBanner: false,
      scaffoldMessengerKey: _messengerKey,
      theme: areaTheme(Brightness.light),
      darkTheme: areaTheme(Brightness.dark),
      themeMode: _themeMode,
      locale: Locale(_english ? 'en' : 'fr'),
      supportedLocales: const [Locale('en'), Locale('fr')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      builder: (context, child) => ColoredBox(
        color: Theme.of(context).scaffoldBackgroundColor,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: child!,
          ),
        ),
      ),
      home: _showSplash
          ? AreaSplash(
              fadingOut: _ready,
              onFadeOutComplete: _finishSplash,
            )
          : _buildDestination(),
    );
  }
}
