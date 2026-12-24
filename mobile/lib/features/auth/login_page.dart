import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/open_url.dart';
import '../../core/theme/area_theme.dart';
import '../../core/widgets/form.dart';
import '../../core/widgets/language_toggle.dart';
import '../../core/widgets/layout.dart';
import '../../core/widgets/state.dart';
import '../../data/api.dart';
import '../../data/backend.dart';
import 'auth_scaffold.dart';
import 'password_field.dart';
import 'server_address_page.dart';

class ServerRow extends StatelessWidget {
  const ServerRow({
    required this.english,
    required this.address,
    required this.onChange,
    super.key,
  });

  final bool english;
  final String address;
  final VoidCallback onChange;

  @override
  Widget build(BuildContext context) {
    final en = english;
    return AreaCard(
      padding: const EdgeInsets.fromLTRB(16, 12, 8, 12),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  tr(en, 'Serveur', 'Server'),
                  style: Theme.of(context).textTheme.labelSmall,
                ),
                const SizedBox(height: 2),
                Text(
                  address.isEmpty ? tr(en, 'Non défini', 'Not set') : address,
                  style: address.isEmpty
                      ? Theme.of(context).textTheme.bodyMedium
                      : areaMono(context),
                ),
              ],
            ),
          ),
          TextButton(
            onPressed: onChange,
            child: Text(tr(en, 'Modifier l’adresse', 'Change address')),
          ),
        ],
      ),
    );
  }
}

class LoginPage extends StatefulWidget {
  const LoginPage({
    required this.english,
    required this.serverAddress,
    required this.backend,
    required this.onRegister,
    required this.onServerChanged,
    required this.onLanguageChanged,
    required this.onAuthenticated,
    super.key,
  });

  final bool english;
  final String serverAddress;
  final AreaBackend backend;
  final VoidCallback onRegister;
  final ValueChanged<String> onServerChanged;
  final ValueChanged<bool> onLanguageChanged;
  final ValueChanged<AreaSession> onAuthenticated;

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _submitting = false;
  bool _googleWaiting = false;
  bool _googleCancelled = false;

  bool get _en => widget.english;

  @override
  void deactivate() {
    _googleCancelled = true;
    super.deactivate();
  }

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  void _openServerDialog() => openServerAddressPage(
    context,
    english: _en,
    current: widget.serverAddress,
    onSaved: widget.onServerChanged,
    backLabel: tr(_en, 'Connexion', 'Sign in'),
  );

  /// Google opens in the browser of the phone, the app waits for the end.
  Future<void> _googleSignIn() async {
    if (_googleWaiting || _submitting) return;
    if (widget.serverAddress.isEmpty) {
      showAreaMessage(
        context,
        tr(
          _en,
          'Définissez d’abord l’adresse du serveur.',
          'Set the server address first.',
        ),
      );
      _openServerDialog();
      return;
    }
    setState(() {
      _googleWaiting = true;
      _googleCancelled = false;
    });
    try {
      final session = await widget.backend.googleSignIn(
        open: openExternalUrl,
        isCancelled: () => _googleCancelled || !mounted,
      );
      if (session != null) {
        widget.onAuthenticated(session);
      } else if (mounted && !_googleCancelled) {
        showAreaMessage(
          context,
          tr(
            _en,
            'La connexion avec Google n’a pas abouti. Réessayez.',
            'Signing in with Google did not work. Try again.',
          ),
        );
      }
    } catch (error) {
      if (mounted) showAreaMessage(context, errorMessage(error, _en));
    } finally {
      if (mounted) setState(() => _googleWaiting = false);
    }
  }

  Future<void> _submit() async {
    if (_submitting) return;

    if (widget.backend.needsServerAddress && widget.serverAddress.isEmpty) {
      showAreaMessage(
        context,
        tr(
          _en,
          'Définissez d’abord l’adresse du serveur.',
          'Set the server address first.',
        ),
      );
      _openServerDialog();
      return;
    }

    if (!_formKey.currentState!.validate()) return;

    setState(() => _submitting = true);

    try {
      final session = await widget.backend.login(
        email: _email.text.trim(),
        password: _password.text,
      );
      widget.onAuthenticated(session);
    } on DemoAuthenticationException catch (error) {
      if (!mounted) return;
      showAreaMessage(context, error.message);
    } on AreaApiException catch (error) {
      if (!mounted) return;

      final message = switch (error.statusCode) {
        401 => tr(_en, 'Identifiants incorrects.', 'Invalid credentials.'),
        403 => tr(
          _en,
          'Confirmez votre email avant de vous connecter.',
          'Confirm your email before signing in.',
        ),
        429 => tr(
          _en,
          'Trop de tentatives. Réessayez plus tard.',
          'Too many attempts. Try again later.',
        ),
        _ => errorMessage(error, _en),
      };

      showAreaMessage(context, message);
    } catch (error) {
      if (!mounted) return;
      showAreaMessage(context, errorMessage(error, _en));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final en = _en;
    final textTheme = Theme.of(context).textTheme;

    return AuthScaffold(
      children: [
        Row(
          children: [
            const Expanded(
              child: Align(alignment: Alignment.centerLeft, child: AreaBrand()),
            ),
            LanguageToggle(
              english: en,
              onChanged: widget.onLanguageChanged,
            ),
          ],
        ),
        const SizedBox(height: 28),
        Semantics(
          header: true,
          child: Text(
            tr(en, 'Connexion', 'Sign in'),
            style: textTheme.headlineMedium,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          tr(
            en,
            'Retrouvez vos workflows et leur historique.',
            'Find your workflows and their history.',
          ),
          style: textTheme.bodyMedium,
        ),
        const SizedBox(height: 4),
        Text(
          tr(
            en,
            'Les champs marqués d’un astérisque (*) sont obligatoires.',
            'Fields marked with an asterisk (*) are required.',
          ),
          style: textTheme.bodySmall,
        ),
        const SizedBox(height: 24),
        Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              LabeledField(
                label: tr(en, 'Email *', 'Email *'),
                child: TextFormField(
                  controller: _email,
                  decoration: InputDecoration(
                    hintText: tr(en, 'vous@exemple.com', 'you@example.com'),
                  ),
                  keyboardType: TextInputType.emailAddress,
                  autofillHints: const [AutofillHints.email],
                  autocorrect: false,
                  textInputAction: TextInputAction.next,
                  validator: (value) => (value ?? '').contains('@')
                      ? null
                      : tr(
                          en,
                          'Saisissez une adresse email valide.',
                          'Enter a valid email address.',
                        ),
                ),
              ),
              const SizedBox(height: 16),
              LabeledField(
                label: tr(en, 'Mot de passe *', 'Password *'),
                child: PasswordField(
                  controller: _password,
                  english: en,
                  hintText: tr(en, 'Votre mot de passe', 'Your password'),
                  onSubmitted: _submit,
                  validator: (value) => (value ?? '').isEmpty
                      ? tr(
                          en,
                          'Saisissez votre mot de passe.',
                          'Enter your password.',
                        )
                      : null,
                ),
              ),
              const SizedBox(height: 24),
              AreaButton(
                label: tr(en, 'Se connecter', 'Sign in'),
                onPressed: _submit,
                busy: _submitting,
              ),
            ],
          ),
        ),
        if (widget.backend.supportsGoogleSignIn) ...[
          const SizedBox(height: 12),
          if (_googleWaiting) ...[
            Text(
              tr(
                en,
                'Terminez la connexion dans votre navigateur, puis revenez ici.',
                'Finish signing in in your browser, then come back here.',
              ),
              style: textTheme.bodyMedium,
              textAlign: TextAlign.center,
            ),
            TextButton(
              onPressed: () => setState(() => _googleCancelled = true),
              child: Text(tr(en, 'Annuler', 'Cancel')),
            ),
          ] else
            AreaButton(
              label: tr(en, 'Continuer avec Google', 'Continue with Google'),
              secondary: true,
              onPressed: _googleSignIn,
            ),
        ],
        const SizedBox(height: 12),
        Wrap(
          alignment: WrapAlignment.center,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text(
              tr(en, 'Pas encore de compte ?', 'No account yet?'),
              style: textTheme.bodyMedium,
            ),
            TextButton(
              onPressed: widget.onRegister,
              child: Text(tr(en, 'Créer un compte', 'Create an account')),
            ),
          ],
        ),
        const SizedBox(height: 28),
        ServerRow(
          english: en,
          address: widget.serverAddress,
          onChange: _openServerDialog,
        ),
      ],
    );
  }
}
