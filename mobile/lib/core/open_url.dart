import 'package:url_launcher/url_launcher.dart';

/// Opens an address in the browser of the phone. Tests replace it.
typedef UrlOpener = Future<bool> Function(Uri uri);

Future<bool> _launchInBrowser(Uri uri) =>
    launchUrl(uri, mode: LaunchMode.externalApplication);

UrlOpener openExternalUrl = _launchInBrowser;
