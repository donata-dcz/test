import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import '../../core/i18n.dart';
import '../../core/theme/area_theme.dart';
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

Future<void> openServerAddressPage(
  BuildContext context, {
  required bool english,
  required String current,
  required ValueChanged<String> onSaved,
  required String backLabel,
  bool warnSignOut = false,
}) {
  return Navigator.of(context).push<void>(
    MaterialPageRoute<void>(
      builder: (_) => ServerAddressPage(
        english: english,
        current: current,
        onSaved: onSaved,
        backLabel: backLabel,
        warnSignOut: warnSignOut,
      ),
    ),
  );
}

class ServerAddressPage extends StatefulWidget {
  const ServerAddressPage({
    required this.english,
    required this.current,
    required this.onSaved,
    required this.backLabel,
    required this.warnSignOut,
    super.key,
  });

  final bool english;
  final String current;
  final ValueChanged<String> onSaved;
  final String backLabel;
  final bool warnSignOut;

  @override
  State<ServerAddressPage> createState() => _ServerAddressPageState();
}

class _ServerAddressPageState extends State<ServerAddressPage> {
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
    final textTheme = Theme.of(context).textTheme;
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(
            horizontal: kPageMargin,
            vertical: 8,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextButton.icon(
                onPressed: () => Navigator.of(context).pop(),
                icon: const Icon(Icons.arrow_back, size: 18),
                label: Text(widget.backLabel),
              ),
              const SizedBox(height: 12),
              Semantics(
                header: true,
                child: Text(
                  tr(en, 'Serveur', 'Server'),
                  style: textTheme.headlineMedium,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                tr(
                  en,
                  'Adresse réseau du serveur AREA utilisée par l’application.',
                  'Network address of the AREA server the app uses.',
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
                      label: tr(en, 'Adresse du serveur', 'Server address'),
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
                        style: textTheme.bodySmall,
                      ),
                    ],
                    const SizedBox(height: 24),
                    AreaButton(
                      label: tr(en, 'Enregistrer', 'Save'),
                      onPressed: _save,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
