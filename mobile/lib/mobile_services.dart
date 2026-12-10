import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class MobilePreferences {
  MobilePreferences._();

  static const _serverAddress = 'area.server_address';
  static const _language = 'area.language';
  static const _theme = 'area.theme';
  static const _session = 'area.session';

  static final FlutterSecureStorage _secureStorage = const FlutterSecureStorage(
    aOptions: AndroidOptions(),
  );

  static Future<String?> readServerAddress() async {
    try {
      final preferences = await SharedPreferences.getInstance();
      return preferences.getString(_serverAddress);
    } catch (_) {
      return null;
    }
  }

  static Future<void> writeServerAddress(String address) async {
    try {
      final preferences = await SharedPreferences.getInstance();
      await preferences.setString(_serverAddress, address);
    } catch (_) {}
  }

  static Future<String?> readLanguage() async {
    try {
      final preferences = await SharedPreferences.getInstance();
      return preferences.getString(_language);
    } catch (_) {
      return null;
    }
  }

  static Future<void> writeLanguage(bool english) async {
    try {
      final preferences = await SharedPreferences.getInstance();
      await preferences.setString(_language, english ? 'en' : 'fr');
    } catch (_) {}
  }

  static Future<String?> readTheme() async {
    try {
      final preferences = await SharedPreferences.getInstance();
      return preferences.getString(_theme);
    } catch (_) {
      return null;
    }
  }

  static Future<void> writeTheme(String theme) async {
    try {
      final preferences = await SharedPreferences.getInstance();
      await preferences.setString(_theme, theme);
    } catch (_) {}
  }

  static Future<String?> readSession() async {
    try {
      return await _secureStorage.read(key: _session);
    } catch (_) {
      return null;
    }
  }

  static Future<void> writeSession(String userJson) async {
    try {
      await _secureStorage.write(key: _session, value: userJson);
    } catch (_) {}
  }

  static Future<void> clearSession() async {
    try {
      await _secureStorage.delete(key: _session);
    } catch (_) {}
  }
}

class AreaApiClient {
  AreaApiClient(this.serverAddress);

  final String serverAddress;

  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    final uri = Uri.parse('$serverAddress/auth/login');
    final response = await http.post(
      uri,
      headers: const {'Content-Type': 'application/json'},
      body: jsonEncode({
        'email': email,
        'password': password,
        'remember': true,
      }),
    );

    if (response.statusCode == 200) {
      final decoded = jsonDecode(response.body);
      if (decoded is Map<String, dynamic>) return decoded;
      throw const FormatException('Invalid login response');
    }

    throw AreaApiException(response.statusCode, response.body);
  }

  Future<Map<String, dynamic>> register({
    required String username,
    required String email,
    required String password,
  }) async {
    final uri = Uri.parse('$serverAddress/auth/register');
    final response = await http.post(
      uri,
      headers: const {'Content-Type': 'application/json'},
      body: jsonEncode({
        'username': username,
        'email': email,
        'password': password,
      }),
    );

    if (response.statusCode == 202) return {};
    throw AreaApiException(response.statusCode, response.body);
  }

  Future<void> logout() async {
    final uri = Uri.parse('$serverAddress/auth/logout');
    await http.post(uri);
  }
}

class AreaApiException implements Exception {
  const AreaApiException(this.statusCode, this.body);

  final int statusCode;
  final String body;

  @override
  String toString() => 'AREA API returned $statusCode';
}
