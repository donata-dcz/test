enum ServerAddressError {
  empty,
  malformed,
  scheme,
  userInfo,
  query,
  fragment,
  port,
  insecure,
}

class ServerAddressResult {
  const ServerAddressResult.valid(String this.address) : error = null;
  const ServerAddressResult.invalid(ServerAddressError this.error)
    : address = null;

  final String? address;
  final ServerAddressError? error;
  bool get isValid => address != null;
}

ServerAddressResult validateServerAddress(
  String raw, {
  required bool allowCleartext,
}) {
  final text = raw.trim();
  if (text.isEmpty) {
    return const ServerAddressResult.invalid(ServerAddressError.empty);
  }
  final uri = Uri.tryParse(text);
  if (uri == null || !uri.hasScheme || uri.host.isEmpty) {
    return const ServerAddressResult.invalid(ServerAddressError.malformed);
  }
  final scheme = uri.scheme.toLowerCase();
  if (scheme != 'http' && scheme != 'https') {
    return const ServerAddressResult.invalid(ServerAddressError.scheme);
  }
  if (uri.userInfo.isNotEmpty) {
    return const ServerAddressResult.invalid(ServerAddressError.userInfo);
  }
  if (uri.hasQuery) {
    return const ServerAddressResult.invalid(ServerAddressError.query);
  }
  if (uri.hasFragment) {
    return const ServerAddressResult.invalid(ServerAddressError.fragment);
  }
  if (uri.hasPort && (uri.port < 1 || uri.port > 65535)) {
    return const ServerAddressResult.invalid(ServerAddressError.port);
  }
  if (scheme == 'http' && !allowCleartext) {
    return const ServerAddressResult.invalid(ServerAddressError.insecure);
  }
  return ServerAddressResult.valid(text.replaceAll(RegExp(r'/+$'), ''));
}

const passwordMinLength = 12;

bool isEmail(String value) =>
    RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(value.trim());

/// The three rules shared with the web client.
({bool length, bool digit, bool special}) passwordCriteria(String password) => (
  length: password.length >= passwordMinLength,
  digit: RegExp(r'\d').hasMatch(password),
  special: RegExp(r'[^\p{L}\p{N}\s]', unicode: true).hasMatch(password),
);

bool isStrongPassword(String password) {
  final c = passwordCriteria(password);
  return c.length && c.digit && c.special;
}
