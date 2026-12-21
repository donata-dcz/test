import 'package:flutter/material.dart';

import '../../data/api.dart';
import '../../data/backend.dart';
import 'confirmation_page.dart';
import 'login_page.dart';
import 'register_page.dart';

class AuthFlow extends StatefulWidget {
  const AuthFlow({
    required this.english,
    required this.serverAddress,
    required this.backend,
    required this.onLanguageChanged,
    required this.onServerChanged,
    required this.onAuthenticated,
    super.key,
  });

  final bool english;
  final String serverAddress;
  final AreaBackend backend;
  final ValueChanged<bool> onLanguageChanged;
  final ValueChanged<String> onServerChanged;
  final ValueChanged<AreaSession> onAuthenticated;

  @override
  State<AuthFlow> createState() => _AuthFlowState();
}

class _AuthFlowState extends State<AuthFlow> {
  bool _registering = false;
  bool _confirmation = false;
  String _email = '';

  @override
  Widget build(BuildContext context) {
    final Widget page;
    if (_confirmation) {
      page = ConfirmationPage(
        english: widget.english,
        email: _email,
        onLanguageChanged: widget.onLanguageChanged,
        onChangeEmail: () => setState(() {
          _confirmation = false;
          _registering = true;
        }),
        onBack: () => setState(() {
          _confirmation = false;
          _registering = false;
        }),
      );
    } else if (_registering) {
      page = RegisterPage(
        english: widget.english,
        serverAddress: widget.serverAddress,
        backend: widget.backend,
        onServerChanged: widget.onServerChanged,
        onLanguageChanged: widget.onLanguageChanged,
        initialEmail: _email,
        onRegistered: (email) => setState(() {
          _email = email;
          _confirmation = true;
        }),
        onLogin: () => setState(() => _registering = false),
      );
    } else {
      page = LoginPage(
        english: widget.english,
        serverAddress: widget.serverAddress,
        backend: widget.backend,
        onRegister: () => setState(() => _registering = true),
        onServerChanged: widget.onServerChanged,
        onLanguageChanged: widget.onLanguageChanged,
        onAuthenticated: widget.onAuthenticated,
      );
    }
    return PopScope(
      canPop: !_registering && !_confirmation,
      onPopInvokedWithResult: (didPop, _) {
        if (didPop) return;
        setState(() {
          if (_confirmation) {
            _confirmation = false;
            _registering = false;
          } else {
            _registering = false;
          }
        });
      },
      child: page,
    );
  }
}
