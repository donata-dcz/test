import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:crypto/crypto.dart';

import '../core/open_url.dart';
import 'api.dart';
import 'models.dart';

/// What the screens need from the server.
abstract class AreaRepository {
  Future<List<Workflow>> workflows();
  Future<Workflow> setWorkflowEnabled(String id, bool enabled);
  Future<List<Execution>> executions({String? workflowId});
  Future<List<ServiceConnection>> services();

  /// The page where the person gives access to [service], or null when the
  /// service is only linked with a demo account on this device.
  Future<Uri?> authorizationUrl(String service);

  Future<void> disconnectService(String service);
}

/// Authentication plus the repository for a session.
abstract class AreaBackend {
  Future<AreaSession> login({required String email, required String password});

  Future<void> register({
    required String username,
    required String email,
    required String password,
  });

  Future<void> logout();

  AreaRepository get repository;

  /// Whether sign-in and registration need a configured server address.
  bool get needsServerAddress => true;

  /// Whether "Continue with Google" is offered.
  bool get supportsGoogleSignIn => false;

  /// Signs in with Google in the browser of the phone. Returns null when
  /// [isCancelled] became true or the person never finished.
  Future<AreaSession?> googleSignIn({
    required UrlOpener open,
    required bool Function() isCancelled,
  }) async => null;
}

typedef BackendFactory = AreaBackend Function(
  String serverAddress,
  AreaSession? session,
);

/// The real backend: talks to the configured AREA server.
class ApiBackend implements AreaBackend, AreaRepository {
  ApiBackend(String serverAddress, AreaSession? session)
    : _client = AreaApiClient(serverAddress, session: session);

  static AreaBackend create(String serverAddress, AreaSession? session) =>
      ApiBackend(serverAddress, session);

  final AreaApiClient _client;

  @override
  bool get needsServerAddress => true;

  @override
  AreaRepository get repository => this;

  @override
  Future<AreaSession> login({
    required String email,
    required String password,
  }) => _client.login(email: email, password: password);

  @override
  Future<void> register({
    required String username,
    required String email,
    required String password,
  }) => _client.register(username: username, email: email, password: password);

  @override
  Future<void> logout() => _client.logout();

  @override
  Future<List<Workflow>> workflows() => _client.listWorkflows();

  @override
  Future<Workflow> setWorkflowEnabled(String id, bool enabled) =>
      _client.setWorkflowEnabled(id, enabled);

  @override
  Future<List<Execution>> executions({String? workflowId}) =>
      _client.listExecutions(workflowId: workflowId);

  @override
  Future<List<ServiceConnection>> services() async {
    final catalogue = await _client.listServices();
    final connections = await _client.listConnections();
    return [
      for (final service in catalogue)
        if (connections[service.id] case final connection?)
          service.copyWith(
            connected: true,
            expired: connection['status'] == 'expired',
            account: (connection['account'] ?? '').toString(),
          )
        else
          service,
    ];
  }

  @override
  Future<Uri?> authorizationUrl(String service) =>
      _client.authorizationUrl(service);

  @override
  Future<void> disconnectService(String service) =>
      _client.disconnectService(service);

  @override
  bool get supportsGoogleSignIn => true;

  @override
  Future<AreaSession?> googleSignIn({
    required UrlOpener open,
    required bool Function() isCancelled,
    Duration every = const Duration(seconds: 2),
    Duration giveUpAfter = const Duration(minutes: 5),
  }) async {
    // The secret never leaves the phone: the server only sees its hash, and
    // hands the session to whoever gives the secret back, once.
    final random = Random.secure();
    final secret = base64UrlEncode([
      for (var i = 0; i < 32; i++) random.nextInt(256),
    ]);
    final hash = sha256.convert(utf8.encode(secret)).toString();
    if (!await open(_client.googleSignInUrl(hash))) {
      throw const FormatException('The browser could not be opened');
    }
    final deadline = DateTime.now().add(giveUpAfter);
    while (!isCancelled() && DateTime.now().isBefore(deadline)) {
      await Future<void>.delayed(every);
      if (isCancelled()) break;
      final session = await _client.collectGoogleSession(secret);
      if (session != null) return session;
    }
    return null;
  }
}

/// In-memory backend used by widget tests and the offline demo.
///
/// The default instance accepts only the demo credentials.
/// [createOpen] creates an instance that accepts any credentials.
class DemoBackend implements AreaBackend, AreaRepository {
  DemoBackend({this._acceptAnyCredentials = false});

  final bool _acceptAnyCredentials;

  static AreaBackend createOpen(String serverAddress, AreaSession? session) =>
      DemoBackend(acceptAnyCredentials: true);

  final List<Workflow> _workflows = [
    const Workflow(
      id: 'gmail-drive-invoices',
      title: 'Factures Gmail vers Drive',
      description: 'Enregistre automatiquement les factures reçues par Gmail.',
      services: ['Gmail', 'Google Drive'],
      enabled: true,
      lastStatus: RunStatus.success,
    ),
    const Workflow(
      id: 'github-discord',
      title: 'GitHub vers Discord',
      description:
          'Envoie une notification Discord lors d’une activité GitHub.',
      services: ['GitHub', 'Discord'],
      enabled: true,
      lastStatus: RunStatus.success,
    ),
    const Workflow(
      id: 'calendar-reminder',
      title: 'Rappel calendrier',
      description: 'Envoie un rappel pour les prochains événements.',
      services: ['Google Calendar', 'Gmail'],
      enabled: true,
      lastStatus: RunStatus.failed,
    ),
  ];

  final List<Execution> _executions = [
    Execution(
      id: 'execution-failed',
      workflowId: 'calendar-reminder',
      workflowTitle: 'Rappel calendrier',
      status: RunStatus.failed,
      event: 'Issue ouverte',
      startedAt: DateTime(2026, 12, 14, 10),
      durationMs: 1250,
      error: 'The notification could not be sent.',
      nodes: const [
        NodeRun(
          service: 'Google Calendar',
          kind: 'Trigger',
          status: RunStatus.success,
        ),
        NodeRun(service: 'Gmail', kind: 'Action', status: RunStatus.failed),
      ],
    ),
    Execution(
      id: 'execution-success',
      workflowId: 'gmail-drive-invoices',
      workflowTitle: 'Factures Gmail vers Drive',
      status: RunStatus.success,
      event: 'Nouveau mail avec pièce jointe',
      startedAt: DateTime(2026, 12, 14, 9, 30),
      durationMs: 840,
      nodes: const [
        NodeRun(service: 'Gmail', kind: 'Trigger', status: RunStatus.success),
        NodeRun(
          service: 'Google Drive',
          kind: 'Action',
          status: RunStatus.success,
        ),
      ],
    ),
  ];

  final List<ServiceConnection> _services = const [
    ServiceConnection(
      id: 'gmail',
      name: 'Gmail',
      connected: true,
      expired: false,
      detail: 'Connected',
    ),
    ServiceConnection(
      id: 'google-drive',
      name: 'Google Drive',
      connected: true,
      expired: false,
      detail: 'Connected',
    ),
    ServiceConnection(
      id: 'discord',
      name: 'Discord',
      connected: true,
      expired: false,
      detail: 'Connected',
    ),
  ];

  @override
  bool get needsServerAddress => false;

  @override
  AreaRepository get repository => this;

  @override
  Future<AreaSession> login({
    required String email,
    required String password,
  }) async {
    final validDemoCredentials =
        email.trim().toLowerCase() == 'demo@area.test' &&
        password == 'Password123!';

    if (!_acceptAnyCredentials && !validDemoCredentials) {
      throw const DemoAuthenticationException('Invalid credentials.');
    }

    return AreaSession(
      user: {'username': 'Demo', 'email': email.trim()},
      token: 'demo-token',
    );
  }

  @override
  Future<void> register({
    required String username,
    required String email,
    required String password,
  }) async {
    if (username.trim().isEmpty || email.trim().isEmpty || password.isEmpty) {
      throw const DemoAuthenticationException('Invalid registration details.');
    }
  }

  @override
  Future<void> logout() async {}

  @override
  Future<List<Workflow>> workflows() async =>
      List<Workflow>.unmodifiable(_workflows);

  @override
  Future<Workflow> setWorkflowEnabled(String id, bool enabled) async {
    final index = _workflows.indexWhere((workflow) => workflow.id == id);

    if (index == -1) {
      throw StateError('Workflow not found: $id');
    }

    final updated = _workflows[index].copyWith(enabled: enabled);
    _workflows[index] = updated;

    return updated;
  }

  @override
  Future<List<Execution>> executions({String? workflowId}) async {
    if (workflowId == null) {
      return List<Execution>.unmodifiable(_executions);
    }

    return List<Execution>.unmodifiable(
      _executions.where((execution) => execution.workflowId == workflowId),
    );
  }

  @override
  Future<List<ServiceConnection>> services() async =>
      List<ServiceConnection>.unmodifiable(_services);

  @override
  bool get supportsGoogleSignIn => false;

  @override
  Future<AreaSession?> googleSignIn({
    required UrlOpener open,
    required bool Function() isCancelled,
  }) async => null;

  @override
  Future<Uri?> authorizationUrl(String service) async => null;

  @override
  Future<void> disconnectService(String service) async {}
}

class DemoAuthenticationException implements Exception {
  const DemoAuthenticationException(this.message);

  final String message;

  @override
  String toString() => message;
}
