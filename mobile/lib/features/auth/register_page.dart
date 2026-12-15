import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/widgets/form.dart';
import '../../core/widgets/layout.dart';
import '../../core/widgets/state.dart';
import '../../data/api.dart';
import '../../data/backend.dart';
import 'auth_scaffold.dart';
import 'password_field.dart';
import 'server_address_page.dart';

class RegisterPage extends StatefulWidget {
  const RegisterPage({
    required this.english,
    required this.serverAddress,
    required this.backend,
    required this.onServerChanged,
    required this.onRegistered,
    required this.onLogin,
    super.key,
  });

  final bool english;
  final String serverAddress;
  final AreaBackend backend;
  final ValueChanged<String> onServerChanged;
  final ValueChanged<String> onRegistered;
  final VoidCallback onLogin;

  @override
  State<RegisterPage> createState() => _RegisterPageState();
}

class _RegisterPageState extends State<RegisterPage> {
  final _formKey = GlobalKey<FormState>();
  final _username = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _submitting = false;

  bool get _en => widget.english;

  @override
  void dispose() {
    _username.dispose();
    _email.dispose();
    _password.dispose();
    super.dispose();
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
      openServerAddressPage(
        context,
        english: _en,
        current: widget.serverAddress,
        onSaved: widget.onServerChanged,
        backLabel: tr(_en, 'Créer un compte', 'Create an account'),
      );
      return;
    }
    if (!_formKey.currentState!.validate()) return;
    setState(() => _submitting = true);
    final email = _email.text.trim();
    try {
      await widget.backend.register(
        username: _username.text.trim(),
        email: email,
        password: _password.text,
      );
      widget.onRegistered(email);
    } on AreaApiException catch (error) {
      if (!mounted) return;
      final message = switch (error.statusCode) {
        409 => tr(
          _en,
          'Ce nom d’utilisateur ou cet email est déjà utilisé.',
          'That username or email is already in use.',
        ),
        422 => tr(
          _en,
          'Certaines informations sont invalides.',
          'Some details are invalid.',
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
        const Align(alignment: Alignment.centerLeft, child: AreaBrand()),
        const SizedBox(height: 28),
        Semantics(
          header: true,
          child: Text(
            tr(en, 'Créer un compte', 'Create an account'),
            style: textTheme.headlineMedium,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          tr(
            en,
            'Un email de confirmation vous sera envoyé.',
            'We will send you a confirmation email.',
          ),
          style: textTheme.bodyMedium,
        ),
        const SizedBox(height: 24),
        Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              LabeledField(
                label: tr(en, 'Nom d’utilisateur *', 'Username *'),
                child: TextFormField(
                  controller: _username,
                  autofillHints: const [AutofillHints.newUsername],
                  autocorrect: false,
                  textInputAction: TextInputAction.next,
                  validator: (value) => (value ?? '').trim().length >= 3
                      ? null
                      : tr(
                          en,
                          'Au moins 3 caractères.',
                          'At least 3 characters.',
                        ),
                ),
              ),
              const SizedBox(height: 16),
              LabeledField(
                label: tr(en, 'Email *', 'Email *'),
                child: TextFormField(
                  controller: _email,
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
                  newPassword: true,
                  onSubmitted: _submit,
                  validator: (value) => (value ?? '').length >= 12
                      ? null
                      : tr(
                          en,
                          'Au moins 12 caractères.',
                          'At least 12 characters.',
                        ),
                ),
              ),
              const SizedBox(height: 6),
              Text(
                tr(en, '12 caractères minimum.', 'Minimum 12 characters.'),
                style: textTheme.bodySmall,
              ),
              const SizedBox(height: 24),
              AreaButton(
                label: tr(en, 'Créer mon compte', 'Create my account'),
                onPressed: _submit,
                busy: _submitting,
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          alignment: WrapAlignment.center,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text(
              tr(en, 'Déjà un compte ?', 'Already have an account?'),
              style: textTheme.bodyMedium,
            ),
            TextButton(
              onPressed: widget.onLogin,
              child: Text(tr(en, 'Se connecter', 'Sign in')),
            ),
          ],
        ),
      ],
    );
  }
}
