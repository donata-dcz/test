import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import 'models.dart';

class AreaApiException implements Exception {
  const AreaApiException(this.statusCode, this.body);

  final int statusCode;
  final String body;

  @override
  String toString() => 'AREA API returned $statusCode';
}

class AreaSession {
  const AreaSession({required this.user, this.token, this.cookie});

  final Map<String, dynamic> user;
  final String? token;
  final String? cookie;

  String get username => (user['username'] ?? user['name'] ?? '').toString();
  String get email => (user['email'] ?? '').toString();
  String get displayName => username.isNotEmpty ? username : email;

  String toJsonString() => jsonEncode({
    'user': user,
    if (token != null) 'token': token,
    if (cookie != null) 'cookie': cookie,
  });

  static AreaSession? fromJsonString(String raw) {
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! Map<String, dynamic>) return null;
      final user = decoded['user'];
      if (user is Map<String, dynamic>) {
        return AreaSession(
          user: user,
          token: decoded['token'] as String?,
          cookie: decoded['cookie'] as String?,
        );
      }
      return AreaSession(user: decoded);
    } catch (_) {
      return null;
    }
  }
}

const _timeout = Duration(seconds: 15);

class AreaApiClient {
  AreaApiClient(this.serverAddress, {this.session});

  final String serverAddress;
  final AreaSession? session;

  Uri _uri(String path, [Map<String, String>? query]) {
    final base = Uri.parse(serverAddress);
    final prefix = base.path.replaceAll(RegExp(r'/+$'), '');
    return base.replace(path: '$prefix$path', queryParameters: query);
  }

  Map<String, String> _headers({bool json = false}) => {
    'Accept': 'application/json',
    if (json) 'Content-Type': 'application/json',
    if (session?.token != null) 'Authorization': 'Bearer ${session!.token}',
    if (session?.cookie != null) 'Cookie': session!.cookie!,
  };

  Future<http.Response> _request(
    String method,
    String path, {
    Map<String, String>? query,
    Object? body,
  }) async {
    final uri = _uri(path, query);
    final headers = _headers(json: body != null);
    final encoded = body == null ? null : jsonEncode(body);
    final http.Response response = switch (method) {
      'GET' => await http.get(uri, headers: headers).timeout(_timeout),
      'POST' =>
        await http.post(uri, headers: headers, body: encoded).timeout(_timeout),
      'PATCH' =>
        await http
            .patch(uri, headers: headers, body: encoded)
            .timeout(_timeout),
      'DELETE' =>
        await http
            .delete(uri, headers: headers, body: encoded)
            .timeout(_timeout),
      _ => throw ArgumentError('Unsupported method $method'),
    };
    if (response.statusCode >= 400) {
      throw AreaApiException(response.statusCode, response.body);
    }
    return response;
  }

  dynamic _decode(http.Response response) {
    if (response.body.isEmpty) return null;
    return jsonDecode(utf8.decode(response.bodyBytes));
  }

  Future<List<dynamic>> _list(String path, {Map<String, String>? query}) async {
    final decoded = _decode(await _request('GET', path, query: query));
    if (decoded is List) return decoded;
    if (decoded is Map && decoded['items'] is List) {
      return decoded['items'] as List;
    }
    throw const FormatException('Expected a list');
  }

  Future<AreaSession> login({
    required String email,
    required String password,
  }) async {
    final response = await _request(
      'POST',
      '/auth/login',
      body: {'email': email, 'password': password, 'remember': true},
    );
    final decoded = _decode(response);
    if (decoded is! Map<String, dynamic>) {
      throw const FormatException('Invalid login response');
    }
    final user = decoded['user'];
    final token = decoded['access_token'] ?? decoded['token'];
    return AreaSession(
      user: user is Map<String, dynamic> ? user : decoded,
      token: token is String ? token : null,
      cookie: _cookieFrom(response.headers),
    );
  }

  Future<void> register({
    required String username,
    required String email,
    required String password,
  }) async {
    await _request(
      'POST',
      '/auth/register',
      body: {'username': username, 'email': email, 'password': password},
    );
  }

  Future<void> logout() async {
    try {
      await _request('POST', '/auth/logout');
    } on Object {
      // Signing out locally must not depend on the server answering.
    }
  }

  Future<List<Workflow>> listWorkflows() async => [
    for (final json in await _list('/workflows'))
      if (json is Map<String, dynamic>) Workflow.fromJson(json),
  ];

  Future<Workflow> setWorkflowEnabled(String id, bool enabled) async {
    final response = await _request(
      'PATCH',
      '/workflows/${Uri.encodeComponent(id)}',
      body: {'enabled': enabled},
    );
    final decoded = _decode(response);
    if (decoded is Map<String, dynamic>) return Workflow.fromJson(decoded);
    throw const FormatException('Invalid workflow response');
  }

  Future<List<Execution>> listExecutions({
    String? workflowId,
    int limit = 50,
  }) async {
    final path = workflowId == null
        ? '/executions'
        : '/workflows/${Uri.encodeComponent(workflowId)}/executions';
    return [
      for (final json in await _list(path, query: {'limit': '$limit'}))
        if (json is Map<String, dynamic>) Execution.fromJson(json),
    ];
  }

  /// The services the signed-in user connected (status, account). Never fails
  /// the list of services: without it they simply all show as not connected.
  Future<Map<String, Map<String, dynamic>>> listConnections() async {
    try {
      return {
        for (final json in await _list('/services/connections'))
          if (json is Map<String, dynamic>)
            (json['service'] ?? '').toString(): json,
      };
    } on AreaApiException catch (error) {
      if (error.statusCode == 401) rethrow;
      return {};
    } on Object {
      return {};
    }
  }

  /// The address of the provider where the person agrees to give access.
  Future<Uri> authorizationUrl(String service) async {
    final response = await _request(
      'POST',
      '/services/${Uri.encodeComponent(service)}/connect',
      body: {'client': 'mobile'},
    );
    final decoded = _decode(response);
    final url = decoded is Map ? decoded['authorization_url'] : null;
    final uri = url is String ? Uri.tryParse(url) : null;
    if (uri == null || uri.scheme != 'https') {
      throw const FormatException('Invalid authorization address');
    }
    return uri;
  }

  Future<void> disconnectService(String service) async {
    await _request(
      'DELETE',
      '/services/${Uri.encodeComponent(service)}/connection',
    );
  }

  /// The page to open in the browser to sign in with Google. [secretHash] is
  /// the SHA-256 of a secret kept by the app (see [collectGoogleSession]).
  Uri googleSignInUrl(String secretHash) =>
      _uri('/auth/oidc/google/login', {'handoff': secretHash});

  /// The session of a Google sign-in finished in the browser, or null while
  /// the person has not finished yet.
  Future<AreaSession?> collectGoogleSession(String secret) async {
    try {
      final response = await _request(
        'POST',
        '/auth/oidc/google/handoff',
        body: {'secret': secret},
      );
      final decoded = _decode(response);
      if (decoded is! Map<String, dynamic>) return null;
      final token = decoded['access_token'];
      return AreaSession(
        user: decoded,
        token: token is String ? token : null,
        cookie: _cookieFrom(response.headers),
      );
    } on AreaApiException catch (error) {
      if (error.statusCode == 404) return null;
      rethrow;
    }
  }

  Future<List<ServiceConnection>> listServices() async => [
    for (final json in await _list('/services'))
      if (json is Map<String, dynamic>) ServiceConnection.fromJson(json),
  ];
}

String? _cookieFrom(Map<String, String> headers) {
  final raw = headers['set-cookie'];
  if (raw == null || raw.isEmpty) return null;
  final pairs = <String>[];
  for (final part in raw.split(RegExp(r',(?=\s*[^;,=\s]+=)'))) {
    final pair = part.split(';').first.trim();
    if (pair.contains('=') && !pair.endsWith('=')) pairs.add(pair);
  }
  return pairs.isEmpty ? null : pairs.join('; ');
}

String? cookieFromHeaders(Map<String, String> headers) => _cookieFrom(headers);
