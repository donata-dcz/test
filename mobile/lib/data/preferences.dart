import 'package:flutter_secure_storage/flutter_secure_storage.dart';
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

  static Future<void> writeSession(String sessionJson) async {
    try {
      await _secureStorage.write(key: _session, value: sessionJson);
    } catch (_) {}
  }

  static Future<void> clearSession() async {
    try {
      await _secureStorage.delete(key: _session);
    } catch (_) {}
  }
}
