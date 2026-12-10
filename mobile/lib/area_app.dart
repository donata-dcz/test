import 'dart:convert';

import 'package:flutter/cupertino.dart' show CupertinoPageTransitionsBuilder;
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import 'mobile_services.dart';

// ---------------------------------------------------------------------------
// Design tokens
//
// The semantic roles below mirror the AREA visual charter (VisualCharter.md)
// and the web tokens in `web/src/styles/tokens.css`. The charter table fixes
// the page, card, border and accent-text values; the remaining roles (muted
// text, chips, status tones, dark-mode status tones) come from the mobile
// design file or are derived from it. Keep them in sync with tokens.css:
// components must use these roles and never raw colours.
// ---------------------------------------------------------------------------

/// Foreground / background pair used by status badges.
@immutable
class AreaTone {
  const AreaTone(this.bg, this.fg);

  final Color bg;
  final Color fg;

  static AreaTone lerp(AreaTone a, AreaTone b, double t) =>
      AreaTone(Color.lerp(a.bg, b.bg, t)!, Color.lerp(a.fg, b.fg, t)!);
}

@immutable
class AreaColors extends ThemeExtension<AreaColors> {
  const AreaColors({
    required this.page,
    required this.card,
    required this.border,
    required this.accentText,
    required this.accentLine,
    required this.text,
    required this.muted,
    required this.action,
    required this.onAction,
    required this.field,
    required this.chip,
    required this.success,
    required this.danger,
    required this.warning,
    required this.neutral,
  });

  /// Main canvas.
  final Color page;

  /// Tables, forms and framed content.
  final Color card;

  /// Card, field and popover boundaries, dividers.
  final Color border;

  /// Links and text accents (AA on page and card surfaces).
  final Color accentText;

  /// Ochre rule marking the active destination.
  final Color accentLine;

  final Color text;
  final Color muted;

  /// Primary action colour and the colour of content drawn on it.
  final Color action;
  final Color onAction;

  final Color field;
  final Color chip;

  final AreaTone success;
  final AreaTone danger;
  final AreaTone warning;
  final AreaTone neutral;

  static const light = AreaColors(
    page: Color(0xFFF7F4EE),
    card: Color(0xFFFFFFFF),
    border: Color(0xFFDBD5C8),
    accentText: Color(0xFF7A5C12),
    accentLine: Color(0xFFA88332),
    text: Color(0xFF14130F),
    muted: Color(0xFF4F4A41),
    action: Color(0xFF14130F),
    onAction: Color(0xFFF7F4EE),
    field: Color(0xFFFFFFFF),
    chip: Color(0xFFECE8DE),
    success: AreaTone(Color(0xFFE3F0E6), Color(0xFF2F6B45)),
    danger: AreaTone(Color(0xFFF8E4E2), Color(0xFFA32A2A)),
    warning: AreaTone(Color(0xFFF6EAD2), Color(0xFF8A5A00)),
    neutral: AreaTone(Color(0xFFECE8DE), Color(0xFF4F4A41)),
  );

  static const dark = AreaColors(
    page: Color(0xFF14130F),
    card: Color(0xFF1D1B16),
    border: Color(0xFF38342C),
    accentText: Color(0xFFD4B26A),
    accentLine: Color(0xFFA88332),
    text: Color(0xFFF7F4EE),
    muted: Color(0xFFB8B1A3),
    action: Color(0xFFF7F4EE),
    onAction: Color(0xFF14130F),
    field: Color(0xFF1D1B16),
    chip: Color(0xFF2A2720),
    success: AreaTone(Color(0xFF1F3327), Color(0xFF8FD0A6)),
    danger: AreaTone(Color(0xFF3A1F1D), Color(0xFFF2A29C)),
    warning: AreaTone(Color(0xFF3A2E14), Color(0xFFE3B866)),
    neutral: AreaTone(Color(0xFF2A2720), Color(0xFFB8B1A3)),
  );

  @override
  AreaColors copyWith() => this;

  @override
  AreaColors lerp(ThemeExtension<AreaColors>? other, double t) {
    if (other is! AreaColors) return this;
    Color c(Color a, Color b) => Color.lerp(a, b, t)!;
    return AreaColors(
      page: c(page, other.page),
      card: c(card, other.card),
      border: c(border, other.border),
      accentText: c(accentText, other.accentText),
      accentLine: c(accentLine, other.accentLine),
      text: c(text, other.text),
      muted: c(muted, other.muted),
      action: c(action, other.action),
      onAction: c(onAction, other.onAction),
      field: c(field, other.field),
      chip: c(chip, other.chip),
      success: AreaTone.lerp(success, other.success, t),
      danger: AreaTone.lerp(danger, other.danger, t),
      warning: AreaTone.lerp(warning, other.warning, t),
      neutral: AreaTone.lerp(neutral, other.neutral, t),
    );
  }
}

extension _AreaContext on BuildContext {
  AreaColors get area => Theme.of(this).extension<AreaColors>()!;
}

// Radii (charter): cards 8, controls 6, chips 4, status badges 5, dialogs 12.
const _radiusCard = 8.0;
const _radiusControl = 6.0;
const _radiusChip = 4.0;
const _radiusBadge = 5.0;
const _radiusDialog = 12.0;

// Interactive targets use the shared 40px touch-target token.
const _touchTarget = 40.0;
const _bottomNavHeight = 64.0; // 4rem

// Motion tokens: fast / base / slow with the shared ease-out curve.
const _motionFast = Duration(milliseconds: 140);
const _motionBase = Duration(milliseconds: 220);
const _easeOut = Curves.easeOutCubic;

// Typography: Newsreader headings, Inter body, IBM Plex Mono metadata
// (bundled in assets/fonts). Mirrors `--letter-spacing-heading` (none).
const _fontBody = 'Inter';
const _fontHeading = 'Newsreader';
const _fontMono = 'IBMPlexMono';
const _headingLetterSpacing = 0.0;

String _tr(bool english, String french, String englishText) =>
    english ? englishText : french;

/// `--page-margin`: 1.25rem on small screens, 2rem from 768px.
double _pageMargin(BuildContext context) =>
    MediaQuery.sizeOf(context).width >= 768 ? 32 : 20;

TextStyle _mono(BuildContext context, {double size = 12, Color? color}) =>
    TextStyle(
      fontFamily: _fontMono,
      fontSize: size,
      height: 1.4,
      fontWeight: FontWeight.w400,
      color: color ?? context.area.muted,
    );

TextTheme _areaTextTheme(AreaColors c) {
  TextStyle inter(double size, FontWeight weight, {Color? color}) => TextStyle(
    fontFamily: _fontBody,
    fontSize: size,
    fontWeight: weight,
    height: 1.5,
    color: color ?? c.text,
  );
  TextStyle heading(double size) => TextStyle(
    fontFamily: _fontHeading,
    fontSize: size,
    fontWeight: FontWeight.w500,
    height: 1.25,
    letterSpacing: _headingLetterSpacing,
    color: c.text,
  );
  return TextTheme(
    headlineMedium: heading(28), // page title
    headlineSmall: heading(22), // dialog / section heading
    titleLarge: heading(20), // brand wordmark
    titleMedium: inter(16, FontWeight.w500), // card title
    titleSmall: inter(15, FontWeight.w500), // row title
    bodyLarge: inter(15, FontWeight.w400),
    bodyMedium: inter(14, FontWeight.w400),
    bodySmall: inter(13, FontWeight.w400, color: c.muted),
    labelLarge: inter(15, FontWeight.w500), // buttons
    labelMedium: inter(13, FontWeight.w500), // field labels
    labelSmall: inter(12, FontWeight.w500), // badges, chips, kickers
  );
}

ThemeData _areaTheme(Brightness brightness) {
  final c = brightness == Brightness.dark ? AreaColors.dark : AreaColors.light;
  final textTheme = _areaTextTheme(c);
  final scheme = ColorScheme(
    brightness: brightness,
    primary: c.action,
    onPrimary: c.onAction,
    secondary: c.accentText,
    onSecondary: c.page,
    error: c.danger.fg,
    onError: c.page,
    surface: c.page,
    onSurface: c.text,
    onSurfaceVariant: c.muted,
    surfaceTint: Colors.transparent,
    surfaceContainerLowest: c.card,
    surfaceContainerLow: c.card,
    surfaceContainer: c.card,
    surfaceContainerHigh: c.chip,
    surfaceContainerHighest: c.chip,
    outline: c.border,
    outlineVariant: c.border,
    primaryContainer: c.chip,
    onPrimaryContainer: c.text,
    secondaryContainer: c.chip,
    onSecondaryContainer: c.text,
    inverseSurface: c.action,
    onInverseSurface: c.onAction,
    inversePrimary: c.accentText,
  );

  OutlineInputBorder inputBorder(Color color, [double width = 1]) =>
      OutlineInputBorder(
        borderRadius: BorderRadius.circular(_radiusControl),
        borderSide: BorderSide(color: color, width: width),
      );

  final buttonShape = RoundedRectangleBorder(
    borderRadius: BorderRadius.circular(_radiusControl),
  );

  return ThemeData(
    useMaterial3: true,
    brightness: brightness,
    colorScheme: scheme,
    fontFamily: _fontBody,
    scaffoldBackgroundColor: c.page,
    canvasColor: c.page,
    textTheme: textTheme,
    extensions: [c],
    focusColor: c.accentText.withValues(alpha: 0.2),
    dividerColor: c.border,
    dividerTheme: DividerThemeData(color: c.border, thickness: 1, space: 1),
    pageTransitionsTheme: PageTransitionsTheme(
      builders: {
        for (final platform in TargetPlatform.values)
          platform: const _AreaPageTransitions(),
      },
    ),
    appBarTheme: AppBarTheme(
      backgroundColor: c.page,
      foregroundColor: c.text,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      scrolledUnderElevation: 0,
    ),
    cardTheme: CardThemeData(
      color: c.card,
      elevation: 0,
      margin: EdgeInsets.zero,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(_radiusCard),
        side: BorderSide(color: c.border),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: c.card,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(_radiusDialog),
        side: BorderSide(color: c.border),
      ),
      titleTextStyle: textTheme.headlineSmall,
      contentTextStyle: textTheme.bodyMedium,
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: c.action,
      contentTextStyle: textTheme.bodyMedium?.copyWith(color: c.onAction),
      actionTextColor: c.onAction,
      shape: buttonShape,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: c.field,
      isDense: false,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      hintStyle: textTheme.bodyLarge?.copyWith(color: c.muted),
      errorStyle: textTheme.labelSmall?.copyWith(
        color: c.danger.fg,
        height: 1.4,
      ),
      errorMaxLines: 3,
      border: inputBorder(c.border),
      enabledBorder: inputBorder(c.border),
      focusedBorder: inputBorder(c.accentText, 2),
      errorBorder: inputBorder(c.danger.fg),
      focusedErrorBorder: inputBorder(c.danger.fg, 2),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: c.action,
        foregroundColor: c.onAction,
        disabledBackgroundColor: c.action,
        disabledForegroundColor: c.onAction,
        minimumSize: const Size(64, 48),
        shape: buttonShape,
        textStyle: textTheme.labelLarge,
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: c.text,
        minimumSize: const Size(64, 48),
        side: BorderSide(color: c.action),
        shape: buttonShape,
        textStyle: textTheme.labelLarge,
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: c.accentText,
        minimumSize: const Size(_touchTarget, 44),
        padding: const EdgeInsets.symmetric(horizontal: 6),
        tapTargetSize: MaterialTapTargetSize.padded,
        shape: buttonShape,
        textStyle: textTheme.labelMedium?.copyWith(
          fontSize: 14,
          decoration: TextDecoration.underline,
          decorationColor: c.accentText,
        ),
      ),
    ),
    iconButtonTheme: IconButtonThemeData(
      style: IconButton.styleFrom(
        foregroundColor: c.muted,
        minimumSize: const Size(44, 44),
      ),
    ),
    switchTheme: SwitchThemeData(
      thumbColor: WidgetStateProperty.resolveWith(
        (states) =>
            states.contains(WidgetState.selected) ? c.onAction : c.muted,
      ),
      trackColor: WidgetStateProperty.resolveWith(
        (states) => states.contains(WidgetState.selected)
            ? c.action
            : Colors.transparent,
      ),
      trackOutlineColor: WidgetStateProperty.resolveWith(
        (states) => states.contains(WidgetState.selected) ? c.action : c.muted,
      ),
      trackOutlineWidth: const WidgetStatePropertyAll(1),
    ),
    segmentedButtonTheme: SegmentedButtonThemeData(
      style: ButtonStyle(
        minimumSize: const WidgetStatePropertyAll(Size(0, 44)),
        shape: WidgetStatePropertyAll(buttonShape),
        side: WidgetStatePropertyAll(BorderSide(color: c.border)),
        textStyle: WidgetStatePropertyAll(
          textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w500),
        ),
        backgroundColor: WidgetStateProperty.resolveWith(
          (states) =>
              states.contains(WidgetState.selected) ? c.action : c.field,
        ),
        foregroundColor: WidgetStateProperty.resolveWith(
          (states) =>
              states.contains(WidgetState.selected) ? c.onAction : c.text,
        ),
      ),
    ),
  );
}

/// Brief ease-out fade; no motion at all when the platform asks to reduce it.
class _AreaPageTransitions extends PageTransitionsBuilder {
  const _AreaPageTransitions();

  @override
  Widget buildTransitions<T>(
    PageRoute<T> route,
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
    Widget child,
  ) {
    if (MediaQuery.disableAnimationsOf(context)) return child;
    if (Theme.of(context).platform == TargetPlatform.iOS) {
      return const CupertinoPageTransitionsBuilder().buildTransitions<T>(
        route,
        context,
        animation,
        secondaryAnimation,
        child,
      );
    }
    return FadeTransition(
      opacity: animation.drive(CurveTween(curve: _easeOut)),
      child: child,
    );
  }
}

class _AreaRoute<T> extends MaterialPageRoute<T> {
  _AreaRoute({required super.builder});

  @override
  Duration get transitionDuration => _motionBase;

  @override
  Duration get reverseTransitionDuration => _motionBase;
}

Future<void> _pushPage(BuildContext context, Widget page) =>
    Navigator.of(context).push<void>(_AreaRoute<void>(builder: (_) => page));

// ---------------------------------------------------------------------------
// App shell
// ---------------------------------------------------------------------------

class AreaApp extends StatefulWidget {
  const AreaApp({super.key});

  @override
  State<AreaApp> createState() => _AreaAppState();
}

class _AreaAppState extends State<AreaApp> with WidgetsBindingObserver {
  ThemeMode _themeMode = ThemeMode.light;
  bool _english = false;
  bool _authenticated = false;
  bool _sessionChanged = false;
  String _serverAddress = 'http://localhost:8000';

  bool get _reduceMotion => WidgetsBinding
      .instance
      .platformDispatcher
      .accessibilityFeatures
      .disableAnimations;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _restorePreferences();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAccessibilityFeatures() {
    if (mounted) setState(() {});
  }

  Future<void> _restorePreferences() async {
    final serverAddress = await MobilePreferences.readServerAddress();
    final language = await MobilePreferences.readLanguage();
    final theme = await MobilePreferences.readTheme();
    final session = await MobilePreferences.readSession();
    if (!mounted) return;
    setState(() {
      if (serverAddress != null && serverAddress.isNotEmpty) {
        _serverAddress = serverAddress;
      }
      _english = language == 'en';
      _themeMode = switch (theme) {
        'dark' => ThemeMode.dark,
        'system' => ThemeMode.system,
        _ => ThemeMode.light,
      };
      if (!_sessionChanged) {
        _authenticated = session != null && session.isNotEmpty;
      }
    });
  }

  Future<void> _setServerAddress(String address) async {
    _sessionChanged = true;
    await MobilePreferences.writeServerAddress(address);
    await MobilePreferences.clearSession();
    if (!mounted) return;
    setState(() {
      _serverAddress = address;
      _authenticated = false;
    });
  }

  Future<void> _setLanguage(bool english) async {
    await MobilePreferences.writeLanguage(english);
    if (!mounted) return;
    setState(() => _english = english);
  }

  Future<void> _setTheme(ThemeMode themeMode) async {
    final value = switch (themeMode) {
      ThemeMode.light => 'light',
      ThemeMode.dark => 'dark',
      ThemeMode.system => 'system',
    };
    await MobilePreferences.writeTheme(value);
    if (!mounted) return;
    setState(() => _themeMode = themeMode);
  }

  Future<void> _signIn(Map<String, dynamic> user) async {
    _sessionChanged = true;
    if (mounted) setState(() => _authenticated = true);
    await MobilePreferences.writeSession(jsonEncode(user));
  }

  Future<void> _signOut() async {
    _sessionChanged = true;
    try {
      await AreaApiClient(_serverAddress).logout();
    } catch (_) {
      // Local logout must still succeed when the server is unavailable.
    }
    await MobilePreferences.clearSession();
    if (!mounted) return;
    setState(() => _authenticated = false);
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'AREA',
      debugShowCheckedModeBanner: false,
      locale: Locale(_english ? 'en' : 'fr'),
      supportedLocales: const [Locale('fr'), Locale('en')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      theme: _areaTheme(Brightness.light),
      darkTheme: _areaTheme(Brightness.dark),
      themeMode: _themeMode,
      themeAnimationDuration: _reduceMotion ? Duration.zero : _motionFast,
      themeAnimationCurve: _easeOut,
      builder: (context, child) => ColoredBox(
        color: context.area.page,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: child!,
          ),
        ),
      ),
      home: _authenticated
          ? AreaHome(
              english: _english,
              themeMode: _themeMode,
              serverAddress: _serverAddress,
              onLanguageChanged: _setLanguage,
              onThemeChanged: _setTheme,
              onServerChanged: _setServerAddress,
              onSignOut: _signOut,
            )
          : AuthFlow(
              english: _english,
              serverAddress: _serverAddress,
              onLanguageChanged: _setLanguage,
              onServerChanged: _setServerAddress,
              onAuthenticated: _signIn,
            ),
    );
  }
}

// ---------------------------------------------------------------------------
// Authentication
// ---------------------------------------------------------------------------

class AuthFlow extends StatefulWidget {
  const AuthFlow({
    required this.english,
    required this.serverAddress,
    required this.onLanguageChanged,
    required this.onServerChanged,
    required this.onAuthenticated,
    super.key,
  });

  final bool english;
  final String serverAddress;
  final ValueChanged<bool> onLanguageChanged;
  final ValueChanged<String> onServerChanged;
  final ValueChanged<Map<String, dynamic>> onAuthenticated;

  @override
  State<AuthFlow> createState() => _AuthFlowState();
}

class _AuthFlowState extends State<AuthFlow> {
  bool _registering = false;
  bool _confirmation = false;
  String _email = '';

  @override
  Widget build(BuildContext context) {
    if (_confirmation) {
      return ConfirmationPage(
        english: widget.english,
        email: _email,
        onBack: () => setState(() => _confirmation = false),
      );
    }
    if (_registering) {
      return RegisterPage(
        english: widget.english,
        serverAddress: widget.serverAddress,
        onSubmit: (email) => setState(() {
          _email = email;
          _confirmation = true;
        }),
        onLogin: () => setState(() => _registering = false),
      );
    }
    return LoginPage(
      english: widget.english,
      serverAddress: widget.serverAddress,
      onRegister: () => setState(() => _registering = true),
      onServerChanged: widget.onServerChanged,
      onLanguageChanged: widget.onLanguageChanged,
      onAuthenticated: widget.onAuthenticated,
    );
  }
}

class LoginPage extends StatefulWidget {
  const LoginPage({
    required this.english,
    required this.serverAddress,
    required this.onRegister,
    required this.onServerChanged,
    required this.onLanguageChanged,
    required this.onAuthenticated,
    super.key,
  });

  final bool english;
  final String serverAddress;
  final VoidCallback onRegister;
  final ValueChanged<String> onServerChanged;
  final ValueChanged<bool> onLanguageChanged;
  final ValueChanged<Map<String, dynamic>> onAuthenticated;

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _showPassword = false;
  bool _submitting = false;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submitLogin() async {
    if (!_formKey.currentState!.validate() || _submitting) return;
    setState(() => _submitting = true);
    final email = _email.text.trim();
    final password = _password.text;

    try {
      if (email == 'demo@area.test' && password == 'Password123!') {
        widget.onAuthenticated({
          'id': 'demo-user',
          'username': 'deniz.test',
          'email': email,
          'email_confirmed_at': '2026-11-30T12:00:00Z',
        });
        return;
      }

      final user = await AreaApiClient(widget.serverAddress)
          .login(email: email, password: password);
      widget.onAuthenticated(user);
    } on AreaApiException catch (error) {
      if (!mounted) return;
      final message = switch (error.statusCode) {
        401 => _tr(
          widget.english,
          'Identifiants incorrects.',
          'Invalid credentials.',
        ),
        403 => _tr(
          widget.english,
          'Confirmez votre email avant de vous connecter.',
          'Confirm your email before signing in.',
        ),
        429 => _tr(
          widget.english,
          'Trop de tentatives. Réessayez plus tard.',
          'Too many attempts. Try again later.',
        ),
        _ => _tr(
          widget.english,
          'Connexion impossible. Vérifiez l’adresse du serveur.',
          'Sign-in failed. Check the server address.',
        ),
      };
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(message)));
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            _tr(
              widget.english,
              'Connexion impossible. Vérifiez l’adresse du serveur.',
              'Sign-in failed. Check the server address.',
            ),
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final en = widget.english;
    final margin = _pageMargin(context);
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(margin, 32, margin, 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const _Brand(),
              const SizedBox(height: 32),
              _PageHeader(
                title: _tr(en, 'Connexion', 'Sign in'),
                subtitle: _tr(
                  en,
                  'Retrouvez vos workflows et leur historique.',
                  'Your workflows and their activity, all in one place.',
                ),
              ),
              const SizedBox(height: 24),
              Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _FieldLabel(_tr(en, 'Email *', 'Email *')),
                    TextFormField(
                      key: const ValueKey('email-input'),
                      controller: _email,
                      keyboardType: TextInputType.emailAddress,
                      textInputAction: TextInputAction.next,
                      autofillHints: const [AutofillHints.email],
                      decoration: InputDecoration(
                        hintText: _tr(
                          en,
                          'vous@example.com',
                          'you@example.com',
                        ),
                      ),
                      validator: (value) => value != null && value.contains('@')
                          ? null
                          : _tr(
                              en,
                              'Saisissez un email valide.',
                              'Enter a valid email address.',
                            ),
                    ),
                    const SizedBox(height: 16),
                    _FieldLabel(_tr(en, 'Mot de passe *', 'Password *')),
                    TextFormField(
                      key: const ValueKey('password-input'),
                      controller: _password,
                      obscureText: !_showPassword,
                      textInputAction: TextInputAction.done,
                      onFieldSubmitted: (_) => _submitLogin(),
                      autofillHints: const [AutofillHints.password],
                      decoration: InputDecoration(
                        hintText: _tr(
                          en,
                          'Votre mot de passe',
                          'Your password',
                        ),
                        suffixIcon: IconButton(
                          tooltip: _showPassword
                              ? _tr(
                                  en,
                                  'Masquer le mot de passe',
                                  'Hide password',
                                )
                              : _tr(
                                  en,
                                  'Afficher le mot de passe',
                                  'Show password',
                                ),
                          onPressed: () =>
                              setState(() => _showPassword = !_showPassword),
                          icon: Icon(
                            _showPassword
                                ? Icons.visibility_off_outlined
                                : Icons.visibility_outlined,
                          ),
                        ),
                      ),
                      validator: (value) => value != null && value.length >= 6
                          ? null
                          : _tr(
                              en,
                              '6 caractères minimum.',
                              'Use at least 6 characters.',
                            ),
                    ),
                    const SizedBox(height: 20),
                    _PrimaryButton(
                      key: const ValueKey('sign-in-button'),
                      label: _tr(en, 'Se connecter', 'Sign in'),
                      loading: _submitting,
                      loadingLabel: _tr(en, 'Connexion en cours', 'Signing in'),
                      onPressed: _submitLogin,
                    ),
                    const SizedBox(height: 12),
                    _SecondaryButton(
                      label: _tr(
                        en,
                        'Continuer avec Google',
                        'Continue with Google',
                      ),
                      onPressed: () => widget.onAuthenticated({
                        'id': 'google-demo-user',
                        'username': 'Google account',
                        'email': 'user@gmail.com',
                        'oidc': {'provider': 'google'},
                      }),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              _SwitchAuthLine(
                prompt: _tr(en, 'Pas encore de compte ?', 'New to AREA?'),
                action: _tr(en, 'Créer un compte', 'Create an account'),
                actionKey: const ValueKey('create-account-link'),
                onPressed: widget.onRegister,
              ),
              const SizedBox(height: 24),
              _ServerCard(
                english: en,
                address: widget.serverAddress,
                onEdit: () => _openServerEditor(
                  context,
                  en,
                  widget.serverAddress,
                  widget.onServerChanged,
                ),
              ),
              const SizedBox(height: 8),
              Align(
                alignment: Alignment.centerRight,
                child: TextButton(
                  onPressed: () => widget.onLanguageChanged(!en),
                  child: Text(
                    en ? 'Français' : 'English',
                    // Names the language the button switches to.
                    locale: Locale(en ? 'fr' : 'en'),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class RegisterPage extends StatefulWidget {
  const RegisterPage({
    required this.english,
    required this.serverAddress,
    required this.onSubmit,
    required this.onLogin,
    super.key,
  });

  final bool english;
  final String serverAddress;
  final ValueChanged<String> onSubmit;
  final VoidCallback onLogin;

  @override
  State<RegisterPage> createState() => _RegisterPageState();
}

class _RegisterPageState extends State<RegisterPage> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submitRegister() async {
    if (!_formKey.currentState!.validate() || _submitting) return;
    setState(() => _submitting = true);
    final email = _email.text.trim();

    try {
      if (!email.endsWith('@area.test')) {
        await AreaApiClient(widget.serverAddress).register(
          username: _name.text.trim(),
          email: email,
          password: _password.text,
        );
      }
      widget.onSubmit(email);
    } on AreaApiException catch (error) {
      if (!mounted) return;
      final message = error.statusCode == 409
          ? _tr(
              widget.english,
              'Ce nom d’utilisateur ou cet email est déjà utilisé.',
              'This username or email is already in use.',
            )
          : _tr(
              widget.english,
              'Inscription impossible. Vérifiez l’adresse du serveur.',
              'Registration failed. Check the server address.',
            );
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(message)));
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            _tr(
              widget.english,
              'Inscription impossible. Vérifiez l’adresse du serveur.',
              'Registration failed. Check the server address.',
            ),
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final en = widget.english;
    final margin = _pageMargin(context);
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(margin, 32, margin, 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const _Brand(),
              const SizedBox(height: 32),
              _PageHeader(
                title: _tr(en, 'Créer un compte', 'Create an account'),
              ),
              const SizedBox(height: 24),
              Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _FieldLabel(_tr(en, 'Nom d’utilisateur *', 'Username *')),
                    TextFormField(
                      key: const ValueKey('username-input'),
                      controller: _name,
                      textCapitalization: TextCapitalization.words,
                      textInputAction: TextInputAction.next,
                      autofillHints: const [AutofillHints.newUsername],
                      validator: (value) =>
                          value != null && value.trim().length >= 2
                          ? null
                          : _tr(
                              en,
                              'Saisissez au moins 2 caractères.',
                              'Enter at least 2 characters.',
                            ),
                    ),
                    const SizedBox(height: 16),
                    _FieldLabel(_tr(en, 'Email *', 'Email *')),
                    TextFormField(
                      key: const ValueKey('register-email-input'),
                      controller: _email,
                      keyboardType: TextInputType.emailAddress,
                      textInputAction: TextInputAction.next,
                      autofillHints: const [AutofillHints.email],
                      decoration: InputDecoration(
                        hintText: _tr(
                          en,
                          'vous@example.com',
                          'you@example.com',
                        ),
                      ),
                      validator: (value) => value != null && value.contains('@')
                          ? null
                          : _tr(
                              en,
                              'Saisissez un email valide.',
                              'Enter a valid email address.',
                            ),
                    ),
                    const SizedBox(height: 16),
                    _FieldLabel(_tr(en, 'Mot de passe *', 'Password *')),
                    TextFormField(
                      key: const ValueKey('register-password-input'),
                      controller: _password,
                      obscureText: true,
                      textInputAction: TextInputAction.done,
                      onFieldSubmitted: (_) => _submitRegister(),
                      autofillHints: const [AutofillHints.newPassword],
                      validator: (value) {
                        final password = value ?? '';
                        final hasDigit = password.contains(RegExp(r'[0-9]'));
                        final hasSpecial = password.contains(
                          RegExp(r'[^A-Za-z0-9 ]'),
                        );
                        if (password.length >= 12 && hasDigit && hasSpecial) {
                          return null;
                        }
                        return _tr(
                          en,
                          '12 caractères minimum, avec un chiffre et un caractère spécial.',
                          'Use at least 12 characters, one digit and one special character.',
                        );
                      },
                    ),
                    const SizedBox(height: 20),
                    _PrimaryButton(
                      key: const ValueKey('register-button'),
                      label: _tr(en, 'Créer mon compte', 'Create my account'),
                      loading: _submitting,
                      loadingLabel: _tr(
                        en,
                        'Création du compte en cours',
                        'Creating your account',
                      ),
                      onPressed: _submitRegister,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              _SwitchAuthLine(
                prompt: _tr(en, 'Déjà un compte ?', 'Already have an account?'),
                action: _tr(en, 'Se connecter', 'Sign in'),
                onPressed: widget.onLogin,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class ConfirmationPage extends StatelessWidget {
  const ConfirmationPage({
    required this.english,
    required this.email,
    required this.onBack,
    super.key,
  });

  final bool english;
  final String email;
  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    final en = english;
    final margin = _pageMargin(context);
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(margin, 32, margin, 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const _Brand(),
              const SizedBox(height: 32),
              _PageHeader(
                title: _tr(en, 'Confirmez votre email', 'Confirm your email'),
                subtitle: _tr(
                  en,
                  'Un lien de confirmation a été envoyé à $email. Ouvrez-le pour activer votre compte.',
                  'A confirmation link was sent to $email. Open it to activate your account.',
                ),
              ),
              const SizedBox(height: 24),
              _PrimaryButton(
                label: _tr(en, 'Retour à la connexion', 'Back to sign in'),
                onPressed: onBack,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class ServerAddressPage extends StatefulWidget {
  const ServerAddressPage({
    required this.english,
    required this.initialAddress,
    required this.onSave,
    super.key,
  });

  final bool english;
  final String initialAddress;
  final ValueChanged<String> onSave;

  @override
  State<ServerAddressPage> createState() => _ServerAddressPageState();
}

class _ServerAddressPageState extends State<ServerAddressPage> {
  late final TextEditingController _address = TextEditingController(
    text: widget.initialAddress,
  );
  final _formKey = GlobalKey<FormState>();

  @override
  void dispose() {
    _address.dispose();
    super.dispose();
  }

  void _save() {
    if (_formKey.currentState!.validate()) {
      widget.onSave(_address.text.trim().replaceAll(RegExp(r'/+$'), ''));
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final en = widget.english;
    return Scaffold(
      body: _Page(
        children: [
          _BackLink(label: _tr(en, 'Retour', 'Back')),
          const SizedBox(height: 8),
          _PageHeader(
            title: _tr(en, 'Serveur', 'Server'),
            subtitle: _tr(
              en,
              'Adresse réseau du serveur AREA utilisée par l’application.',
              'Network address of the AREA server used by this app.',
            ),
          ),
          const SizedBox(height: 24),
          Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _FieldLabel(_tr(en, 'Adresse du serveur', 'Server address')),
                TextFormField(
                  key: const ValueKey('server-address-input'),
                  controller: _address,
                  keyboardType: TextInputType.url,
                  textInputAction: TextInputAction.done,
                  onFieldSubmitted: (_) => _save(),
                  autocorrect: false,
                  style: _mono(context, size: 14, color: context.area.text),
                  decoration: const InputDecoration(
                    hintText: 'https://area.example.com',
                  ),
                  validator: (value) {
                    final uri = Uri.tryParse(value?.trim() ?? '');
                    if (uri == null ||
                        !const ['http', 'https'].contains(uri.scheme) ||
                        uri.host.isEmpty) {
                      return _tr(
                        en,
                        'Saisissez une URL HTTP(S) valide.',
                        'Enter a valid HTTP(S) URL.',
                      );
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 20),
                _PrimaryButton(
                  label: _tr(en, 'Enregistrer', 'Save'),
                  onPressed: _save,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

void _openServerEditor(
  BuildContext context,
  bool english,
  String address,
  ValueChanged<String> onSave,
) {
  _pushPage(
    context,
    ServerAddressPage(
      english: english,
      initialAddress: address,
      onSave: onSave,
    ),
  );
}

// ---------------------------------------------------------------------------
// Demo data (localised: nothing user-facing is hard-coded to one language)
// ---------------------------------------------------------------------------

/// A user-facing string available in both supported languages.
class AreaString {
  const AreaString(this.fr, this.en);
  final String fr;
  final String en;
  String of(bool english) => english ? en : fr;
}

enum AreaStatus {
  success,
  failure,
  skipped,
  inactive,
  notRun,
  connected,
  expired,
  disconnected,
}

class Workflow {
  Workflow({
    required this.id,
    required this.title,
    required this.description,
    required this.services,
    required this.lastStatus,
    required this.lastRun,
    required this.enabled,
  });

  final String id;
  final AreaString title;
  final AreaString description;
  final List<String> services;
  final AreaStatus lastStatus;
  final AreaString lastRun;
  bool enabled;
}

List<Workflow> _demoWorkflows() => [
  Workflow(
    id: 'gmail-drive',
    title: const AreaString(
      'Factures Gmail vers Drive',
      'Gmail invoices to Drive',
    ),
    description: const AreaString(
      'Quand un email avec pièce jointe arrive dans le libellé Factures',
      'When an email with an attachment arrives in the Invoices label',
    ),
    services: ['Google', 'Discord'],
    lastStatus: AreaStatus.success,
    lastRun: const AreaString('Il y a 14 min', '14 min ago'),
    enabled: true,
  ),
  Workflow(
    id: 'github-critical',
    title: const AreaString(
      'Issues GitHub critiques',
      'Critical GitHub issues',
    ),
    description: const AreaString(
      'Quand une issue reçoit le label critical',
      'When an issue gets the critical label',
    ),
    services: ['GitHub', 'Discord', 'Notion', 'Google'],
    lastStatus: AreaStatus.failure,
    lastRun: const AreaString(
      'Il y a 2 h · Discord a répondu 429',
      '2 h ago · Discord replied 429',
    ),
    enabled: true,
  ),
  Workflow(
    id: 'rss-weekly',
    title: const AreaString('Veille RSS hebdomadaire', 'Weekly RSS watch'),
    description: const AreaString(
      'Chaque nouvel article du blog de l’équipe',
      'Every new article on the team blog',
    ),
    services: ['Flux RSS', 'Notion'],
    lastStatus: AreaStatus.skipped,
    lastRun: const AreaString('Il y a 3 h', '3 h ago'),
    enabled: true,
  ),
  Workflow(
    id: 'calendar-reminder',
    title: const AreaString('Rappel des échéances', 'Deadline reminders'),
    description: const AreaString(
      '24 h avant un évènement Google Agenda',
      '24 h before a Google Calendar event',
    ),
    services: ['Google', 'Discord'],
    lastStatus: AreaStatus.inactive,
    lastRun: const AreaString(
      'Désactivé le 4 déc. 2026',
      'Disabled Dec 4, 2026',
    ),
    enabled: false,
  ),
  Workflow(
    id: 'weekly-summary',
    title: const AreaString(
      'Résumé des nouvelles issues',
      'New issues summary',
    ),
    description: const AreaString(
      'Chaque lundi, un récapitulatif des issues assignées',
      'Every Monday, a summary of assigned issues',
    ),
    services: ['GitHub', 'Discord'],
    lastStatus: AreaStatus.success,
    lastRun: const AreaString('Hier, 09:00', 'Yesterday, 09:00'),
    enabled: true,
  ),
];

class Execution {
  const Execution({
    required this.id,
    required this.workflowId,
    required this.workflowTitle,
    required this.time,
    required this.duration,
    required this.status,
    required this.event,
    this.error,
  });

  final String id;
  final String workflowId;
  final AreaString workflowTitle;
  final AreaString time;
  final AreaString duration;
  final AreaStatus status;
  final AreaString event;
  final AreaString? error;
}

const _gmailTitle = AreaString(
  'Factures Gmail vers Drive',
  'Gmail invoices to Drive',
);
const _githubTitle = AreaString(
  'Issues GitHub critiques',
  'Critical GitHub issues',
);
const _rssTitle = AreaString('Veille RSS hebdomadaire', 'Weekly RSS watch');
const _gmailEvent = AreaString(
  'Email avec pièce jointe reçu dans Factures',
  'Email with attachment received in Invoices',
);

const _demoExecutions = [
  Execution(
    id: '1842',
    workflowId: 'gmail-drive',
    workflowTitle: _gmailTitle,
    time: AreaString('Aujourd’hui, 14:38:53', 'Today, 14:38:53'),
    duration: AreaString('1,2 s', '1.2 s'),
    status: AreaStatus.success,
    event: _gmailEvent,
  ),
  Execution(
    id: '1841',
    workflowId: 'github-critical',
    workflowTitle: _githubTitle,
    time: AreaString('Aujourd’hui, 12:50:53', 'Today, 12:50:53'),
    duration: AreaString('3,4 s', '3.4 s'),
    status: AreaStatus.failure,
    event: AreaString(
      'Issue #214 étiquetée critical',
      'Issue #214 labelled critical',
    ),
    error: AreaString('Discord a répondu 429', 'Discord replied 429'),
  ),
  Execution(
    id: '1840',
    workflowId: 'rss-weekly',
    workflowTitle: _rssTitle,
    time: AreaString('Aujourd’hui, 11:50:53', 'Today, 11:50:53'),
    duration: AreaString('0,4 s', '0.4 s'),
    status: AreaStatus.skipped,
    event: AreaString(
      'Nouvel article détecté sur le blog de l’équipe',
      'New article detected on the team blog',
    ),
  ),
  Execution(
    id: '1839',
    workflowId: 'gmail-drive',
    workflowTitle: _gmailTitle,
    time: AreaString('Aujourd’hui, 09:50:53', 'Today, 09:50:53'),
    duration: AreaString('1,6 s', '1.6 s'),
    status: AreaStatus.success,
    event: _gmailEvent,
  ),
  Execution(
    id: '1838',
    workflowId: 'github-critical',
    workflowTitle: _githubTitle,
    time: AreaString('Hier, 14:50:53', 'Yesterday, 14:50:53'),
    duration: AreaString('2,9 s', '2.9 s'),
    status: AreaStatus.success,
    event: AreaString(
      'Issue #210 étiquetée critical',
      'Issue #210 labelled critical',
    ),
  ),
];

// ---------------------------------------------------------------------------
// Authenticated shell
// ---------------------------------------------------------------------------

class AreaHome extends StatefulWidget {
  const AreaHome({
    required this.english,
    required this.themeMode,
    required this.serverAddress,
    required this.onLanguageChanged,
    required this.onThemeChanged,
    required this.onServerChanged,
    required this.onSignOut,
    super.key,
  });

  final bool english;
  final ThemeMode themeMode;
  final String serverAddress;
  final ValueChanged<bool> onLanguageChanged;
  final ValueChanged<ThemeMode> onThemeChanged;
  final ValueChanged<String> onServerChanged;
  final VoidCallback onSignOut;

  @override
  State<AreaHome> createState() => _AreaHomeState();
}

class _AreaHomeState extends State<AreaHome> {
  int _selectedIndex = 0;
  late final List<Workflow> _workflows = _demoWorkflows();
  final Map<String, bool> _connected = {
    'Discord': false,
    'GitHub': true,
    'Google': true,
    'Notion': true,
  };

  void _toggleWorkflow(Workflow workflow, bool enabled) {
    setState(() => workflow.enabled = enabled);
  }

  void _openExecution(BuildContext context, Execution execution) {
    _pushPage(
      context,
      ExecutionDetailPage(english: widget.english, execution: execution),
    );
  }

  @override
  Widget build(BuildContext context) {
    final en = widget.english;
    final pages = [
      WorkflowsPage(
        english: en,
        workflows: _workflows,
        onToggle: _toggleWorkflow,
        onOpen: (workflow) => _pushPage(
          context,
          WorkflowDetailPage(
            english: en,
            workflow: workflow,
            onToggle: (value) => _toggleWorkflow(workflow, value),
            onOpenExecution: (execution) => _openExecution(context, execution),
          ),
        ),
      ),
      ServicesPage(
        english: en,
        connected: _connected,
        onToggle: (service, value) =>
            setState(() => _connected[service] = value),
      ),
      HistoryPage(
        english: en,
        onOpen: (execution) => _openExecution(context, execution),
      ),
      SettingsPage(
        english: en,
        themeMode: widget.themeMode,
        serverAddress: widget.serverAddress,
        onLanguageChanged: widget.onLanguageChanged,
        onThemeChanged: widget.onThemeChanged,
        onServerChanged: widget.onServerChanged,
        onSignOut: widget.onSignOut,
      ),
    ];
    return Scaffold(
      body: IndexedStack(index: _selectedIndex, children: pages),
      bottomNavigationBar: _BottomNav(
        labels: [
          _tr(en, 'Workflows', 'Workflows'),
          _tr(en, 'Services', 'Services'),
          _tr(en, 'Historique', 'History'),
          _tr(en, 'Paramètres', 'Settings'),
        ],
        selectedIndex: _selectedIndex,
        onSelected: (index) => setState(() => _selectedIndex = index),
      ),
    );
  }
}

/// Four-destination bottom navigation: at least 4rem high, clear of the
/// device safe area, with an ochre rule marking the active destination.
class _BottomNav extends StatelessWidget {
  const _BottomNav({
    required this.labels,
    required this.selectedIndex,
    required this.onSelected,
  });

  final List<String> labels;
  final int selectedIndex;
  final ValueChanged<int> onSelected;

  @override
  Widget build(BuildContext context) {
    final c = context.area;
    return Material(
      color: c.page,
      child: DecoratedBox(
        decoration: BoxDecoration(
          border: Border(top: BorderSide(color: c.border)),
        ),
        child: SafeArea(
          top: false,
          child: SizedBox(
            height: _bottomNavHeight,
            child: Row(
              children: [
                for (var index = 0; index < labels.length; index++)
                  Expanded(
                    child: _NavItem(
                      label: labels[index],
                      selected: index == selectedIndex,
                      position: index + 1,
                      total: labels.length,
                      onTap: () => onSelected(index),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _NavItem extends StatelessWidget {
  const _NavItem({
    required this.label,
    required this.selected,
    required this.position,
    required this.total,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final int position;
  final int total;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.area;
    return Semantics(
      button: true,
      selected: selected,
      label: '$label, $position/$total',
      excludeSemantics: true,
      onTap: onTap,
      child: InkWell(
        onTap: onTap,
        child: Stack(
          children: [
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              child: AnimatedContainer(
                duration: _motionFast,
                curve: _easeOut,
                height: 2,
                color: selected ? c.accentLine : Colors.transparent,
              ),
            ),
            Center(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.labelMedium
                    ?.copyWith(color: selected ? c.text : c.muted),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// Workflows
// ---------------------------------------------------------------------------

class WorkflowsPage extends StatelessWidget {
  const WorkflowsPage({
    required this.english,
    required this.workflows,
    required this.onToggle,
    required this.onOpen,
    super.key,
  });

  final bool english;
  final List<Workflow> workflows;
  final void Function(Workflow, bool) onToggle;
  final ValueChanged<Workflow> onOpen;

  @override
  Widget build(BuildContext context) {
    final activeCount = workflows.where((workflow) => workflow.enabled).length;
    return _Page(
      children: [
        const _Brand(compact: true),
        const SizedBox(height: 16),
        _PageHeader(
          title: _tr(english, 'Mes workflows', 'My workflows'),
          subtitle: _tr(
            english,
            '${workflows.length} workflows, dont $activeCount actifs',
            '${workflows.length} workflows, $activeCount active',
          ),
        ),
        const SizedBox(height: 8),
        for (var index = 0; index < workflows.length; index++) ...[
          if (index > 0) const Divider(),
          _WorkflowRow(
            english: english,
            workflow: workflows[index],
            onToggle: (value) => onToggle(workflows[index], value),
            onTap: () => onOpen(workflows[index]),
          ),
        ],
      ],
    );
  }
}

class _WorkflowRow extends StatelessWidget {
  const _WorkflowRow({
    required this.english,
    required this.workflow,
    required this.onToggle,
    required this.onTap,
  });

  final bool english;
  final Workflow workflow;
  final ValueChanged<bool> onToggle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final title = workflow.title.of(english);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Stack(
        children: [
          // The whole row opens the workflow; the switch sits above it.
          InkWell(
            onTap: onTap,
            borderRadius: BorderRadius.circular(_radiusControl),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: const EdgeInsets.only(right: 56),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(title, style: theme.textTheme.titleSmall),
                        const SizedBox(height: 2),
                        Text(
                          workflow.description.of(english),
                          style: theme.textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 10),
                  _ServiceChain(workflow.services),
                  const SizedBox(height: 10),
                  Wrap(
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: 8,
                    runSpacing: 4,
                    children: [
                      _StatusTag(workflow.lastStatus, english: english),
                      Text(
                        workflow.lastRun.of(english),
                        style: theme.textTheme.bodySmall,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          Positioned(
            top: 0,
            right: 0,
            child: Semantics(
              label: title,
              child: Switch(value: workflow.enabled, onChanged: onToggle),
            ),
          ),
        ],
      ),
    );
  }
}

class WorkflowDetailPage extends StatefulWidget {
  const WorkflowDetailPage({
    required this.english,
    required this.workflow,
    required this.onToggle,
    required this.onOpenExecution,
    super.key,
  });

  final bool english;
  final Workflow workflow;
  final ValueChanged<bool> onToggle;
  final ValueChanged<Execution> onOpenExecution;

  @override
  State<WorkflowDetailPage> createState() => _WorkflowDetailPageState();
}

class _WorkflowDetailPageState extends State<WorkflowDetailPage> {
  @override
  Widget build(BuildContext context) {
    final workflow = widget.workflow;
    final en = widget.english;
    final theme = Theme.of(context);
    final executions = _demoExecutions
        .where((execution) => execution.workflowId == workflow.id)
        .take(2)
        .toList();
    return Scaffold(
      body: _Page(
        children: [
          _BackLink(label: _tr(en, 'Mes workflows', 'My workflows')),
          const SizedBox(height: 8),
          _PageHeader(
            title: workflow.title.of(en),
            subtitle: workflow.description.of(en),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: Text(
                  _tr(
                    en,
                    'Statut : ${workflow.enabled ? 'activé' : 'désactivé'}',
                    'Status: ${workflow.enabled ? 'enabled' : 'disabled'}',
                  ),
                  style: theme.textTheme.titleSmall,
                ),
              ),
              Semantics(
                label: _tr(en, 'Activer le workflow', 'Enable workflow'),
                child: Switch(
                  value: workflow.enabled,
                  onChanged: (value) {
                    setState(() => workflow.enabled = value);
                    widget.onToggle(value);
                  },
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          _Card(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _SectionLabel(
                  _tr(en, 'Structure (lecture seule)', 'Structure (read only)'),
                ),
                const SizedBox(height: 6),
                _StepRow(
                  index: 'A',
                  service: workflow.services.first,
                  caption: 'Trigger',
                ),
                for (var i = 1; i < workflow.services.length; i++)
                  _StepRow(
                    index: '$i',
                    service: workflow.services[i],
                    caption: _tr(en, 'Réaction', 'Reaction'),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          _SectionLabel(_tr(en, 'Dernières exécutions', 'Recent runs')),
          const SizedBox(height: 4),
          for (var index = 0; index < executions.length; index++) ...[
            if (index > 0) const Divider(),
            _ExecutionRow(
              english: en,
              execution: executions[index],
              onTap: () => widget.onOpenExecution(executions[index]),
            ),
          ],
          if (executions.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 16),
              child: Text(
                _tr(en, 'Aucune exécution pour le moment.', 'No runs yet.'),
                style: theme.textTheme.bodySmall,
              ),
            ),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// History
// ---------------------------------------------------------------------------

class HistoryPage extends StatelessWidget {
  const HistoryPage({required this.english, required this.onOpen, super.key});

  final bool english;
  final ValueChanged<Execution> onOpen;

  @override
  Widget build(BuildContext context) {
    final en = english;
    return _Page(
      children: [
        _PageHeader(
          kicker: _tr(en, 'Historique', 'History'),
          title: _tr(en, 'Historique', 'History'),
          subtitle: _tr(
            en,
            'Chaque exécution de vos workflows, conservée 30 jours.',
            'Every workflow run, retained for 30 days.',
          ),
        ),
        const SizedBox(height: 8),
        for (var index = 0; index < _demoExecutions.length; index++) ...[
          if (index > 0) const Divider(),
          _ExecutionRow(
            english: en,
            execution: _demoExecutions[index],
            onTap: () => onOpen(_demoExecutions[index]),
          ),
        ],
      ],
    );
  }
}

class _ExecutionRow extends StatelessWidget {
  const _ExecutionRow({
    required this.english,
    required this.execution,
    required this.onTap,
  });

  final bool english;
  final Execution execution;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(_radiusControl),
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 56),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 10),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '#${execution.id} · ${execution.workflowTitle.of(english)}',
                      style: theme.textTheme.titleSmall,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${execution.time.of(english)} · ${execution.duration.of(english)}',
                      style: _mono(context),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              _StatusTag(execution.status, english: english),
            ],
          ),
        ),
      ),
    );
  }
}

class ExecutionDetailPage extends StatelessWidget {
  const ExecutionDetailPage({
    required this.english,
    required this.execution,
    super.key,
  });

  final bool english;
  final Execution execution;

  @override
  Widget build(BuildContext context) {
    final en = english;
    final c = context.area;
    final failed = execution.status == AreaStatus.failure;
    final steps = [
      (
        execution.workflowTitle.fr.contains('GitHub') ? 'GitHub' : 'Google',
        AreaStatus.success,
      ),
      ('Discord', failed ? AreaStatus.failure : AreaStatus.success),
      ('Notion', failed ? AreaStatus.notRun : AreaStatus.success),
      ('Google', failed ? AreaStatus.notRun : AreaStatus.success),
    ];
    final error = execution.error;
    return Scaffold(
      body: _Page(
        children: [
          _BackLink(label: _tr(en, 'Historique', 'History')),
          const SizedBox(height: 8),
          _PageHeader(
            title: 'Run #${execution.id}',
            subtitle: execution.workflowTitle.of(en),
          ),
          const SizedBox(height: 16),
          _Card(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: _SectionLabel(_tr(en, 'Résultat', 'Result')),
                    ),
                    _StatusTag(execution.status, english: en),
                  ],
                ),
                const SizedBox(height: 8),
                _InfoLine(
                  _tr(en, 'Évènement :', 'Event:'),
                  execution.event.of(en),
                ),
                _InfoLine(
                  _tr(en, 'Début :', 'Started:'),
                  execution.time.of(en),
                ),
                _InfoLine(
                  _tr(en, 'Durée :', 'Duration:'),
                  execution.duration.of(en),
                ),
              ],
            ),
          ),
          if (error != null) ...[
            const SizedBox(height: 12),
            _Card(
              background: c.danger.bg,
              borderColor: c.danger.bg,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _SectionLabel(_tr(en, 'Erreur', 'Error'), color: c.danger.fg),
                  const SizedBox(height: 4),
                  Text(
                    error.of(en),
                    style: _mono(context, size: 13, color: c.danger.fg),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 24),
          _SectionLabel(_tr(en, 'Nœuds', 'Nodes')),
          const SizedBox(height: 8),
          _Card(
            child: Column(
              children: [
                for (var index = 0; index < steps.length; index++)
                  _StepRow(
                    index: index == 0 ? 'A' : '$index',
                    service: steps[index].$1,
                    caption: _statusLabel(steps[index].$2, en),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _InfoLine extends StatelessWidget {
  const _InfoLine(this.label, this.value);
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 3),
    child: Text.rich(
      TextSpan(
        children: [
          TextSpan(text: '$label '),
          TextSpan(
            text: value,
            style: TextStyle(color: context.area.text),
          ),
        ],
      ),
      style: _mono(context, size: 13),
    ),
  );
}

class _StepRow extends StatelessWidget {
  const _StepRow({
    required this.index,
    required this.service,
    required this.caption,
  });

  final String index;
  final String service;
  final String caption;

  @override
  Widget build(BuildContext context) {
    final c = context.area;
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          ExcludeSemantics(
            child: Container(
              width: 28,
              height: 28,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                border: Border.all(color: c.accentLine),
                borderRadius: BorderRadius.circular(_radiusControl),
              ),
              child: Text(index, style: _mono(context, color: c.accentText)),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(service, style: theme.textTheme.titleSmall),
                Text(caption, style: theme.textTheme.bodySmall),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------

class ServicesPage extends StatelessWidget {
  const ServicesPage({
    required this.english,
    required this.connected,
    required this.onToggle,
    super.key,
  });

  final bool english;
  final Map<String, bool> connected;
  final void Function(String, bool) onToggle;

  @override
  Widget build(BuildContext context) {
    final en = english;
    const linkedServices = ['Discord', 'GitHub', 'Google', 'Notion'];
    final active = linkedServices
        .where((service) => connected[service] ?? false)
        .length;
    final toReconnect = linkedServices.length - active;
    final summary = toReconnect == 0
        ? _tr(en, '$active actifs', '$active active')
        : _tr(
            en,
            '$active actifs, $toReconnect à reconnecter',
            '$active active, $toReconnect to reconnect',
          );
    return _Page(
      children: [
        _PageHeader(
          kicker: _tr(en, 'Services', 'Services'),
          title: _tr(en, 'Services', 'Services'),
          subtitle: _tr(
            en,
            'Accès limité via OAuth2, retirable à tout moment.',
            'Limited OAuth2 access, revocable at any time.',
          ),
        ),
        const SizedBox(height: 20),
        _SectionLabel(
          '${_tr(en, 'Comptes connectés', 'Connected accounts')} · $summary',
        ),
        const SizedBox(height: 8),
        for (var index = 0; index < linkedServices.length; index++) ...[
          if (index > 0) const Divider(),
          _ConnectedServiceRow(
            english: en,
            service: linkedServices[index],
            connected: connected[linkedServices[index]] ?? false,
            onToggle: (value) => onToggle(linkedServices[index], value),
          ),
        ],
        const SizedBox(height: 24),
        _SectionLabel(_tr(en, 'Autres services', 'Other services')),
        const SizedBox(height: 4),
        _SimpleServiceRow(
          title: _tr(en, 'Flux RSS', 'RSS feed'),
          detail: _tr(en, 'Aucun compte requis', 'No account required'),
        ),
        const Divider(),
        _SimpleServiceRow(
          title: _tr(en, 'Minuteur', 'Timer'),
          detail: _tr(en, 'Aucun compte requis', 'No account required'),
        ),
      ],
    );
  }
}

class _ConnectedServiceRow extends StatelessWidget {
  const _ConnectedServiceRow({
    required this.english,
    required this.service,
    required this.connected,
    required this.onToggle,
  });

  final bool english;
  final String service;
  final bool connected;
  final ValueChanged<bool> onToggle;

  @override
  Widget build(BuildContext context) {
    final en = english;
    final theme = Theme.of(context);
    final expired = service == 'Discord' && !connected;
    final status = expired
        ? AreaStatus.expired
        : connected
        ? AreaStatus.connected
        : AreaStatus.disconnected;
    final detail = expired
        ? _tr(
            en,
            'Autorisation expirée le 7 déc. 2026. Les 2 workflows qui l’utilisent sont en pause.',
            'Authorization expired Dec 7, 2026. The 2 workflows using it are paused.',
          )
        : !connected
        ? _tr(
            en,
            'Reconnectez ce service pour réactiver ses workflows.',
            'Reconnect this service to re-enable its workflows.',
          )
        : switch (service) {
            'GitHub' => 'deniz-test · 2 workflows',
            'Google' => 'deniz.test@gmail.com · 2 workflows',
            'Notion' =>
              '${_tr(en, 'Espace AREA', 'AREA workspace')} · 2 workflows',
            _ => '2 workflows',
          };

    final header = Row(
      children: [
        Expanded(child: Text(service, style: theme.textTheme.titleSmall)),
        _StatusTag(status, english: en),
      ],
    );
    final detailText = Text(
      detail,
      style: expired ? theme.textTheme.bodySmall : _mono(context),
    );

    if (expired) {
      // An account that needs attention stands out as a card with the
      // primary action, as in the mobile design.
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: _Card(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              header,
              const SizedBox(height: 6),
              detailText,
              const SizedBox(height: 12),
              _PrimaryButton(
                label: _tr(en, 'Reconnecter', 'Reconnect'),
                onPressed: () => onToggle(true),
              ),
            ],
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [header, const SizedBox(height: 2), detailText],
            ),
          ),
          const SizedBox(width: 8),
          TextButton(
            onPressed: () => onToggle(!connected),
            child: Text(
              connected
                  ? _tr(en, 'Déconnecter', 'Disconnect')
                  : _tr(en, 'Reconnecter', 'Reconnect'),
              semanticsLabel: connected
                  ? _tr(en, 'Déconnecter $service', 'Disconnect $service')
                  : _tr(en, 'Reconnecter $service', 'Reconnect $service'),
            ),
          ),
        ],
      ),
    );
  }
}

class _SimpleServiceRow extends StatelessWidget {
  const _SimpleServiceRow({required this.title, required this.detail});
  final String title;
  final String detail;

  @override
  Widget build(BuildContext context) => ConstrainedBox(
    constraints: const BoxConstraints(minHeight: 56),
    child: Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Align(
        alignment: Alignment.centerLeft,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: Theme.of(context).textTheme.titleSmall),
            Text(detail, style: _mono(context)),
          ],
        ),
      ),
    ),
  );
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

class SettingsPage extends StatelessWidget {
  const SettingsPage({
    required this.english,
    required this.themeMode,
    required this.serverAddress,
    required this.onLanguageChanged,
    required this.onThemeChanged,
    required this.onServerChanged,
    required this.onSignOut,
    super.key,
  });

  final bool english;
  final ThemeMode themeMode;
  final String serverAddress;
  final ValueChanged<bool> onLanguageChanged;
  final ValueChanged<ThemeMode> onThemeChanged;
  final ValueChanged<String> onServerChanged;
  final VoidCallback onSignOut;

  Future<void> _confirmSignOut(BuildContext context) async {
    final en = english;
    final shouldSignOut = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(_tr(en, 'Se déconnecter ?', 'Sign out?')),
        content: Text(
          _tr(
            en,
            'Votre session AREA sera fermée sur cet appareil.',
            'Your AREA session will be closed on this device.',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(_tr(en, 'Annuler', 'Cancel')),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: Text(_tr(en, 'Se déconnecter', 'Sign out')),
          ),
        ],
      ),
    );
    if (shouldSignOut == true) onSignOut();
  }

  @override
  Widget build(BuildContext context) {
    final en = english;
    final theme = Theme.of(context);
    return _Page(
      children: [
        _PageHeader(
          kicker: _tr(en, 'Paramètres', 'Settings'),
          title: _tr(en, 'Paramètres', 'Settings'),
          subtitle: _tr(
            en,
            'Votre compte, la langue de l’interface et la sécurité.',
            'Your account, interface language and security.',
          ),
        ),
        const SizedBox(height: 20),
        _Card(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _SectionLabel(_tr(en, 'Profil', 'Profile')),
              const SizedBox(height: 6),
              Text('deniz.test', style: theme.textTheme.titleSmall),
              Text(
                'deniz.test@epitech.eu · ${_tr(en, 'confirmé le 30 nov. 2026', 'confirmed Nov 30, 2026')}',
                style: theme.textTheme.bodySmall,
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        _FieldLabel(_tr(en, 'Langue', 'Language')),
        SegmentedButton<bool>(
          showSelectedIcon: false,
          segments: const [
            ButtonSegment(value: false, label: Text('Français')),
            ButtonSegment(value: true, label: Text('English')),
          ],
          selected: {english},
          onSelectionChanged: (values) => onLanguageChanged(values.first),
        ),
        const SizedBox(height: 20),
        _FieldLabel(_tr(en, 'Thème', 'Theme')),
        SegmentedButton<ThemeMode>(
          showSelectedIcon: false,
          segments: [
            ButtonSegment(
              value: ThemeMode.light,
              label: Text(_tr(en, 'Clair', 'Light')),
            ),
            ButtonSegment(
              value: ThemeMode.dark,
              label: Text(_tr(en, 'Sombre', 'Dark')),
            ),
            ButtonSegment(
              value: ThemeMode.system,
              label: Text(_tr(en, 'Système', 'System')),
            ),
          ],
          selected: {themeMode},
          onSelectionChanged: (values) => onThemeChanged(values.first),
        ),
        const SizedBox(height: 20),
        Semantics(
          button: true,
          label:
              '${_tr(en, 'Serveur', 'Server')}: $serverAddress. ${_tr(en, 'Modifier l’adresse', 'Edit address')}',
          excludeSemantics: true,
          onTap: () =>
              _openServerEditor(context, en, serverAddress, onServerChanged),
          child: _Card(
            onTap: () =>
                _openServerEditor(context, en, serverAddress, onServerChanged),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _SectionLabel(_tr(en, 'Serveur', 'Server')),
                      const SizedBox(height: 4),
                      Text(
                        serverAddress,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: _mono(context, size: 13),
                      ),
                    ],
                  ),
                ),
                Icon(Icons.chevron_right, color: context.area.muted),
              ],
            ),
          ),
        ),
        const SizedBox(height: 32),
        _SecondaryButton(
          label: _tr(en, 'Se déconnecter', 'Sign out'),
          onPressed: () => _confirmSignOut(context),
        ),
      ],
    );
  }
}

// ---------------------------------------------------------------------------
// Shared components
// ---------------------------------------------------------------------------

/// Scrolling page body with the shared page margin and safe-area handling.
class _Page extends StatelessWidget {
  const _Page({required this.children});
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final margin = _pageMargin(context);
    return SafeArea(
      child: ListView(
        padding: EdgeInsets.fromLTRB(margin, 24, margin, 24),
        children: children,
      ),
    );
  }
}

class _PageHeader extends StatelessWidget {
  const _PageHeader({required this.title, this.kicker, this.subtitle});
  final String title;
  final String? kicker;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (kicker != null) ...[
          _SectionLabel(kicker!),
          const SizedBox(height: 6),
        ],
        Semantics(
          header: true,
          child: Text(title, style: theme.textTheme.headlineMedium),
        ),
        if (subtitle != null) ...[
          const SizedBox(height: 6),
          Text(
            subtitle!,
            style: theme.textTheme.bodyMedium?.copyWith(
              color: context.area.muted,
            ),
          ),
        ],
      ],
    );
  }
}

class _Card extends StatelessWidget {
  const _Card({
    required this.child,
    this.background,
    this.borderColor,
    this.onTap,
  });

  final Widget child;
  final Color? background;
  final Color? borderColor;
  final VoidCallback? onTap;

  static const _padding = EdgeInsets.symmetric(horizontal: 16, vertical: 14);

  @override
  Widget build(BuildContext context) {
    final c = context.area;
    // Material (not DecoratedBox) so ink feedback is drawn above the fill.
    return Material(
      color: background ?? c.card,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(_radiusCard),
        side: BorderSide(color: borderColor ?? c.border),
      ),
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: _padding,
          child: SizedBox(width: double.infinity, child: child),
        ),
      ),
    );
  }
}

class _ServerCard extends StatelessWidget {
  const _ServerCard({
    required this.english,
    required this.address,
    required this.onEdit,
  });

  final bool english;
  final String address;
  final VoidCallback onEdit;

  @override
  Widget build(BuildContext context) {
    return _Card(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _SectionLabel(_tr(english, 'Serveur', 'Server')),
          const SizedBox(height: 4),
          Text(address, style: _mono(context, size: 13)),
          const SizedBox(height: 4),
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton(
              onPressed: onEdit,
              style: TextButton.styleFrom(
                padding: EdgeInsets.zero,
                alignment: Alignment.centerLeft,
              ),
              child: Text(_tr(english, 'Modifier l’adresse', 'Edit address')),
            ),
          ),
        ],
      ),
    );
  }
}

/// "Already have an account? Sign in" style line.
class _SwitchAuthLine extends StatelessWidget {
  const _SwitchAuthLine({
    required this.prompt,
    required this.action,
    required this.onPressed,
    this.actionKey,
  });

  final String prompt;
  final String action;
  final VoidCallback onPressed;
  final Key? actionKey;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      alignment: WrapAlignment.center,
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: 4,
      children: [
        Text(prompt, style: Theme.of(context).textTheme.bodySmall),
        TextButton(key: actionKey, onPressed: onPressed, child: Text(action)),
      ],
    );
  }
}

/// "← Back" link shown at the top of detail pages.
class _BackLink extends StatelessWidget {
  const _BackLink({required this.label});
  final String label;

  @override
  Widget build(BuildContext context) {
    final c = context.area;
    return Align(
      alignment: Alignment.centerLeft,
      child: Semantics(
        button: true,
        label: label,
        excludeSemantics: true,
        onTap: () => Navigator.of(context).maybePop(),
        child: InkWell(
          onTap: () => Navigator.of(context).maybePop(),
          borderRadius: BorderRadius.circular(_radiusControl),
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 44),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.arrow_back, size: 18, color: c.accentText),
                const SizedBox(width: 6),
                Text(
                  label,
                  style: Theme.of(context).textTheme.labelMedium
                      ?.copyWith(fontSize: 14, color: c.accentText),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// AREA mark: an open node linked to a filled ochre node, plus the wordmark.
class _Brand extends StatelessWidget {
  const _Brand({this.compact = false});
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final c = context.area;
    return Semantics(
      label: 'AREA',
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(
            width: 30,
            height: 12,
            child: Stack(
              alignment: Alignment.centerLeft,
              children: [
                Positioned(
                  left: 1,
                  child: Container(
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(color: c.text, width: 1.5),
                    ),
                  ),
                ),
                Positioned(
                  left: 9,
                  child: Container(width: 12, height: 1.5, color: c.text),
                ),
                Positioned(
                  left: 18.5,
                  child: Container(
                    width: 9,
                    height: 9,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: c.accentLine,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Text(
            'Area',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
              fontSize: compact ? 19 : 20,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}

class _FieldLabel extends StatelessWidget {
  const _FieldLabel(this.label);
  final String label;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 6),
    child: Text(label, style: Theme.of(context).textTheme.labelMedium),
  );
}

/// Small uppercase label ("kicker") used for section and card headings.
class _SectionLabel extends StatelessWidget {
  const _SectionLabel(this.label, {this.color});
  final String label;
  final Color? color;

  @override
  Widget build(BuildContext context) => Text(
    label.toUpperCase(),
    style: Theme.of(context).textTheme.labelSmall?.copyWith(
      letterSpacing: 0.72, // .06em at 12px
      color: color ?? context.area.muted,
    ),
  );
}

class _PrimaryButton extends StatelessWidget {
  const _PrimaryButton({
    required this.label,
    required this.onPressed,
    this.loading = false,
    this.loadingLabel,
    super.key,
  });

  final String label;
  final VoidCallback onPressed;
  final bool loading;
  final String? loadingLabel;

  @override
  Widget build(BuildContext context) {
    final c = context.area;
    return Semantics(
      label: loading ? (loadingLabel ?? label) : label,
      button: true,
      enabled: !loading,
      excludeSemantics: true,
      onTap: loading ? null : onPressed,
      child: SizedBox(
        height: 48,
        child: FilledButton(
          onPressed: loading ? null : onPressed,
          // Same size while loading: the spinner replaces the label in place.
          child: loading
              ? SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: c.onAction,
                  ),
                )
              : Text(label),
        ),
      ),
    );
  }
}

class _SecondaryButton extends StatelessWidget {
  const _SecondaryButton({required this.label, required this.onPressed});
  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 48,
    child: OutlinedButton(onPressed: onPressed, child: Text(label)),
  );
}

/// Chain of service chips: Google → Discord → …
class _ServiceChain extends StatelessWidget {
  const _ServiceChain(this.services);
  final List<String> services;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: 4,
      runSpacing: 4,
      children: [
        for (var index = 0; index < services.length; index++) ...[
          if (index > 0)
            ExcludeSemantics(
              child: Text('→', style: Theme.of(context).textTheme.bodySmall),
            ),
          _ServiceTag(services[index]),
        ],
      ],
    );
  }
}

class _ServiceTag extends StatelessWidget {
  const _ServiceTag(this.name);
  final String name;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: context.area.chip,
      borderRadius: BorderRadius.circular(_radiusChip),
    ),
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      child: Text(
        name,
        style: Theme.of(context).textTheme.labelSmall
            ?.copyWith(color: context.area.text),
      ),
    ),
  );
}

String _statusLabel(AreaStatus status, bool english) => switch (status) {
  AreaStatus.success => _tr(english, 'Réussi', 'Succeeded'),
  AreaStatus.failure => _tr(english, 'Échec', 'Failed'),
  AreaStatus.skipped => _tr(english, 'Ignoré', 'Skipped'),
  AreaStatus.inactive => _tr(english, 'Inactif', 'Inactive'),
  AreaStatus.notRun => _tr(english, 'Non exécuté', 'Not run'),
  AreaStatus.connected => _tr(english, 'Connecté', 'Connected'),
  AreaStatus.expired => _tr(english, 'Accès expiré', 'Access expired'),
  AreaStatus.disconnected => _tr(english, 'Déconnecté', 'Disconnected'),
};

/// Status badge. The label always carries the meaning; colour only reinforces.
class _StatusTag extends StatelessWidget {
  const _StatusTag(this.status, {required this.english});
  final AreaStatus status;
  final bool english;

  @override
  Widget build(BuildContext context) {
    final c = context.area;
    final tone = switch (status) {
      AreaStatus.success || AreaStatus.connected => c.success,
      AreaStatus.failure => c.danger,
      AreaStatus.expired => c.warning,
      _ => c.neutral,
    };
    return DecoratedBox(
      decoration: BoxDecoration(
        color: tone.bg,
        borderRadius: BorderRadius.circular(_radiusBadge),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
        child: Text(
          _statusLabel(status, english),
          style: Theme.of(context).textTheme.labelSmall
              ?.copyWith(color: tone.fg),
        ),
      ),
    );
  }
}
