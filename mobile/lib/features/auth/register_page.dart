import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/theme/tokens.dart';
import '../../core/validation.dart';
import '../../core/widgets/form.dart';
import '../../core/widgets/language_toggle.dart';
import '../../core/widgets/layout.dart';
import '../../core/widgets/state.dart';
import '../../data/api.dart';
import '../../data/backend.dart';
import 'auth_scaffold.dart';
import 'login_page.dart' show ServerRow;
import 'password_criteria.dart';
import 'password_field.dart';
import 'server_address_page.dart';

class RegisterPage extends StatefulWidget {
  const RegisterPage({
    required this.english,
    required this.serverAddress,
    required this.backend,
    required this.onServerChanged,
    required this.onLanguageChanged,
    required this.onRegistered,
    required this.onLogin,
    this.initialEmail = '',
    super.key,
  });

  final ValueChanged<bool> onLanguageChanged;
  final String initialEmail;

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
  final _confirm = TextEditingController();
  bool _submitting = false;
  bool _terms = false;
  bool _termsError = false;

  @override
  void initState() {
    super.initState();
    _email.text = widget.initialEmail;
    _password.addListener(() => setState(() {}));
  }

  bool get _en => widget.english;

  @override
  void dispose() {
    _username.dispose();
    _email.dispose();
    _password.dispose();
    _confirm.dispose();
    super.dispose();
  }

  void _openServerDialog() => openServerAddressPage(
    context,
    english: _en,
    current: widget.serverAddress,
    onSaved: widget.onServerChanged,
    backLabel: tr(_en, 'Créer un compte', 'Create an account'),
  );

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
    final valid = _formKey.currentState!.validate();
    setState(() => _termsError = !_terms);
    if (!valid || !_terms) return;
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

  Widget _help(TextTheme textTheme, String text) => Padding(
    padding: const EdgeInsets.only(top: 6),
    child: Text(text, style: textTheme.bodySmall),
  );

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
            LanguageToggle(english: en, onChanged: widget.onLanguageChanged),
          ],
        ),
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
        const SizedBox(height: 4),
        Text(
          tr(
            en,
            'Les champs marqués d’un astérisque (*) sont obligatoires.',
            'Fields marked with an asterisk (*) are required.',
          ),
          style: textTheme.bodySmall,
        ),
        const SizedBox(height: 16),
        ServerRow(
          english: en,
          address: widget.serverAddress,
          onChange: _openServerDialog,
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
                  validator: (value) => (value ?? '').trim().isNotEmpty
                      ? null
                      : tr(
                          en,
                          'Ce champ est obligatoire.',
                          'This field is required.',
                        ),
                ),
              ),
              _help(
                textTheme,
                tr(
                  en,
                  'Affiché dans l’application et dans vos notifications.',
                  'Shown in the app and in your notifications.',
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
                  validator: (value) => isEmail(value ?? '')
                      ? null
                      : tr(
                          en,
                          'Saisissez une adresse email valide, par exemple nom@domaine.fr.',
                          'Enter a valid email address, for example name@domain.com.',
                        ),
                ),
              ),
              _help(
                textTheme,
                tr(
                  en,
                  'Un lien de confirmation y sera envoyé.',
                  'A confirmation link will be sent there.',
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
                  validator: (value) => isStrongPassword(value ?? '')
                      ? null
                      : tr(
                          en,
                          'Le mot de passe doit contenir au moins 12 caractères, dont un chiffre et un caractère spécial.',
                          'The password must have at least 12 characters, including a digit and a special character.',
                        ),
                ),
              ),
              const SizedBox(height: 8),
              PasswordCriteria(password: _password.text, english: en),
              const SizedBox(height: 16),
              LabeledField(
                label: tr(
                  en,
                  'Confirmer le mot de passe *',
                  'Confirm password *',
                ),
                child: PasswordField(
                  controller: _confirm,
                  english: en,
                  newPassword: true,
                  validator: (value) {
                    if ((value ?? '').isEmpty) {
                      return tr(
                        en,
                        'Ce champ est obligatoire.',
                        'This field is required.',
                      );
                    }
                    return value == _password.text
                        ? null
                        : tr(
                            en,
                            'Les deux mots de passe ne correspondent pas.',
                            'The two passwords do not match.',
                          );
                  },
                ),
              ),
              const SizedBox(height: 16),
              Text(
                tr(
                  en,
                  'Votre pseudo, votre email et votre mot de passe servent uniquement à créer et retrouver votre compte.',
                  'Your username, email and password are only used to create and find your account.',
                ),
                style: textTheme.bodySmall,
              ),
              const SizedBox(height: 8),
              CheckboxListTile(
                contentPadding: EdgeInsets.zero,
                controlAffinity: ListTileControlAffinity.leading,
                value: _terms,
                onChanged: (value) => setState(() {
                  _terms = value ?? false;
                  if (_terms) _termsError = false;
                }),
                title: Text(
                  tr(
                    en,
                    'J’accepte les conditions d’utilisation',
                    'I accept the terms of use',
                  ),
                  style: textTheme.bodyMedium,
                ),
                subtitle: _termsError
                    ? Text(
                        tr(
                          en,
                          'Acceptez les conditions d’utilisation pour créer un compte.',
                          'Accept the terms of use to create an account.',
                        ),
                        style: textTheme.bodySmall?.copyWith(
                          color: context.tokens.danger,
                        ),
                      )
                    : null,
              ),
              const SizedBox(height: 16),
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
