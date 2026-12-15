import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/validation.dart';
import '../../core/widgets/form.dart';

String serverAddressErrorText(ServerAddressError error, bool en) =>
    switch (error) {
      ServerAddressError.empty => tr(
        en,
        'Saisissez une adresse.',
        'Enter an address.',
      ),
      ServerAddressError.malformed => tr(
        en,
        'Adresse invalide. Exemple : https://area.exemple.fr',
        'Invalid address. Example: https://area.example.com',
      ),
      ServerAddressError.scheme => tr(
        en,
        'Utilisez http ou https.',
        'Use http or https.',
      ),
      ServerAddressError.userInfo => tr(
        en,
        'N’incluez ni identifiant ni mot de passe dans l’adresse.',
        'Do not put a user name or password in the address.',
      ),
      ServerAddressError.query => tr(
        en,
        'L’adresse ne doit pas contenir de paramètres (?...).',
        'The address must not contain query parameters (?...).',
      ),
      ServerAddressError.fragment => tr(
        en,
        'L’adresse ne doit pas contenir de fragment (#...).',
        'The address must not contain a fragment (#...).',
      ),
      ServerAddressError.port => tr(
        en,
        'Port invalide (1 à 65535).',
        'Invalid port (1 to 65535).',
      ),
      ServerAddressError.insecure => tr(
        en,
        'Cette version exige HTTPS.',
        'This build requires HTTPS.',
      ),
    };

Future<void> showServerAddressDialog(
  BuildContext context, {
  required bool english,
  required String current,
  required ValueChanged<String> onSaved,
  bool warnSignOut = false,
}) {
  return showDialog<void>(
    context: context,
    builder: (dialogContext) => _ServerAddressDialog(
      english: english,
      current: current,
      onSaved: onSaved,
      warnSignOut: warnSignOut,
    ),
  );
}

class _ServerAddressDialog extends StatefulWidget {
  const _ServerAddressDialog({
    required this.english,
    required this.current,
    required this.onSaved,
    required this.warnSignOut,
  });

  final bool english;
  final String current;
  final ValueChanged<String> onSaved;
  final bool warnSignOut;

  @override
  State<_ServerAddressDialog> createState() => _ServerAddressDialogState();
}

class _ServerAddressDialogState extends State<_ServerAddressDialog> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _controller = TextEditingController(
    text: widget.current,
  );

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  ServerAddressResult _check(String? value) =>
      validateServerAddress(value ?? '', allowCleartext: kDebugMode);

  void _save() {
    if (!_formKey.currentState!.validate()) return;
    final result = _check(_controller.text);
    Navigator.of(context).pop();
    widget.onSaved(result.address!);
  }

  @override
  Widget build(BuildContext context) {
    final en = widget.english;
    return AlertDialog(
      title: Semantics(
        header: true,
        child: Text(tr(en, 'Adresse du serveur', 'Server address')),
      ),
      content: SingleChildScrollView(
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              LabeledField(
                label: tr(en, 'Adresse du serveur AREA', 'AREA server address'),
                child: TextFormField(
                  controller: _controller,
                  keyboardType: TextInputType.url,
                  autocorrect: false,
                  enableSuggestions: false,
                  textInputAction: TextInputAction.done,
                  onFieldSubmitted: (_) => _save(),
                  decoration: InputDecoration(
                    hintText: kDebugMode
                        ? 'http://10.0.2.2:8080'
                        : 'https://area.example.com',
                  ),
                  validator: (value) {
                    final error = _check(value).error;
                    return error == null
                        ? null
                        : serverAddressErrorText(error, en);
                  },
                ),
              ),
              if (widget.warnSignOut) ...[
                const SizedBox(height: 12),
                Text(
                  tr(
                    en,
                    'Changer de serveur vous déconnecte.',
                    'Changing the server signs you out.',
                  ),
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(tr(en, 'Annuler', 'Cancel')),
        ),
        FilledButton(
          onPressed: _save,
          child: Text(tr(en, 'Enregistrer', 'Save')),
        ),
      ],
    );
  }
}
