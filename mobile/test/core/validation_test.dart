import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/core/validation.dart';

void main() {
  ServerAddressResult check(String raw, {bool cleartext = false}) =>
      validateServerAddress(raw, allowCleartext: cleartext);

  group('server address', () {
    test('accepts https with and without a path prefix, and trims', () {
      expect(
        check(' https://area.example.com ').address,
        'https://area.example.com',
      );
      expect(
        check('https://example.com/area/').address,
        'https://example.com/area',
      );
      expect(check('https://example.com:8443').isValid, isTrue);
    });

    test('refuses cleartext http unless explicitly allowed (debug builds)', () {
      expect(check('http://10.0.2.2:8000').error, ServerAddressError.insecure);
      expect(check('http://10.0.2.2:8000', cleartext: true).isValid, isTrue);
    });

    test('refuses empty and malformed values', () {
      expect(check('').error, ServerAddressError.empty);
      expect(check('   ').error, ServerAddressError.empty);
      expect(check('example.com').error, ServerAddressError.malformed);
      expect(check('https://').error, ServerAddressError.malformed);
    });

    test('refuses other schemes', () {
      expect(check('ftp://example.com').error, ServerAddressError.scheme);
      expect(check('javascript:alert(1)').error, isNotNull);
    });

    test('refuses credentials, query strings and fragments in the address', () {
      expect(
        check('https://user:pass@example.com').error,
        ServerAddressError.userInfo,
      );
      expect(
        check('https://example.com?token=abc').error,
        ServerAddressError.query,
      );
      expect(
        check('https://example.com#top').error,
        ServerAddressError.fragment,
      );
    });

    test('refuses an invalid port', () {
      expect(check('https://example.com:0').error, ServerAddressError.port);
    });
  });

  group('password and email rules shared with the web', () {
    test('a password needs 12 characters, a digit and a special character', () {
      expect(isStrongPassword('Password123!'), isTrue);
      expect(isStrongPassword('Password1234'), isFalse);
      expect(isStrongPassword('Password!!!!!'), isFalse);
      expect(isStrongPassword('Pass1!'), isFalse);
      final c = passwordCriteria('abc');
      expect((c.length, c.digit, c.special), (false, false, false));
    });

    test('emails need an at sign and a dotted domain', () {
      expect(isEmail('nom@domaine.fr'), isTrue);
      expect(isEmail('nom@domaine'), isFalse);
      expect(isEmail('nom domaine@x.fr'), isFalse);
    });
  });
}
