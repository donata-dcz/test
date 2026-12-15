import 'package:flutter/material.dart';

import '../../core/i18n.dart';

class PasswordField extends StatefulWidget {
  const PasswordField({
    required this.controller,
    required this.english,
    required this.validator,
    this.newPassword = false,
    this.onSubmitted,
    this.hintText,
    super.key,
  });

  final TextEditingController controller;
  final bool english;
  final FormFieldValidator<String> validator;
  final bool newPassword;
  final VoidCallback? onSubmitted;
  final String? hintText;

  @override
  State<PasswordField> createState() => _PasswordFieldState();
}

class _PasswordFieldState extends State<PasswordField> {
  bool _visible = false;

  @override
  Widget build(BuildContext context) {
    final en = widget.english;
    return TextFormField(
      controller: widget.controller,
      obscureText: !_visible,
      autocorrect: false,
      enableSuggestions: false,
      autofillHints: [
        widget.newPassword ? AutofillHints.newPassword : AutofillHints.password,
      ],
      textInputAction: widget.onSubmitted == null
          ? TextInputAction.next
          : TextInputAction.done,
      onFieldSubmitted: (_) => widget.onSubmitted?.call(),
      validator: widget.validator,
      decoration: InputDecoration(
        hintText: widget.hintText,
        suffixIcon: IconButton(
          tooltip: _visible
              ? tr(en, 'Masquer le mot de passe', 'Hide password')
              : tr(en, 'Afficher le mot de passe', 'Show password'),
          icon: Icon(
            _visible
                ? Icons.visibility_off_outlined
                : Icons.visibility_outlined,
          ),
          onPressed: () => setState(() => _visible = !_visible),
        ),
      ),
    );
  }
}
