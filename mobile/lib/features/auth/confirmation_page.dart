import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/widgets/form.dart';
import '../../core/widgets/language_toggle.dart';
import '../../core/widgets/layout.dart';
import 'auth_scaffold.dart';

class ConfirmationPage extends StatelessWidget {
  const ConfirmationPage({
    required this.english,
    required this.email,
    required this.onBack,
    required this.onChangeEmail,
    required this.onLanguageChanged,
    super.key,
  });

  final bool english;
  final String email;
  final VoidCallback onBack;
  final VoidCallback onChangeEmail;
  final ValueChanged<bool> onLanguageChanged;

  @override
  Widget build(BuildContext context) {
    final en = english;
    final textTheme = Theme.of(context).textTheme;
    return AuthScaffold(
      children: [
        Row(
          children: [
            const Expanded(
              child: Align(alignment: Alignment.centerLeft, child: AreaBrand()),
            ),
            LanguageToggle(english: en, onChanged: onLanguageChanged),
          ],
        ),
        const SizedBox(height: 28),
        Semantics(
          header: true,
          child: Text(
            tr(en, 'Confirmez votre email', 'Confirm your email'),
            style: textTheme.headlineMedium,
          ),
        ),
        const SizedBox(height: 10),
        Text(
          tr(
            en,
            'Nous avons envoyé un lien de confirmation à $email. Confirmez votre adresse, puis connectez-vous.',
            'We sent a confirmation link to $email. Confirm your address, then sign in.',
          ),
          style: textTheme.bodyLarge,
        ),
        const SizedBox(height: 28),
        AreaButton(
          label: tr(en, 'Retour à la connexion', 'Back to sign in'),
          onPressed: onBack,
        ),
        const SizedBox(height: 12),
        AreaButton(
          label: tr(en, 'Modifier l’adresse email', 'Change email address'),
          secondary: true,
          onPressed: onChangeEmail,
        ),
      ],
    );
  }
}
