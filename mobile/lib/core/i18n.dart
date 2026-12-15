import 'dart:async';
import 'dart:io';

import '../data/api.dart';

String tr(bool english, String french, String englishText) =>
    english ? englishText : french;

String errorMessage(Object error, bool en) {
  if (error is AreaApiException) {
    return switch (error.statusCode) {
      401 => tr(
        en,
        'Session expirée. Reconnectez-vous.',
        'Session expired. Sign in again.',
      ),
      403 => tr(en, 'Action non autorisée.', 'You are not allowed to do this.'),
      404 => tr(
        en,
        'Ressource introuvable sur ce serveur.',
        'Not found on this server.',
      ),
      429 => tr(
        en,
        'Trop de requêtes. Réessayez dans un instant.',
        'Too many requests. Try again shortly.',
      ),
      >= 500 => tr(
        en,
        'Le serveur a rencontré une erreur.',
        'The server hit an error.',
      ),
      _ => tr(en, 'La requête a échoué.', 'The request failed.'),
    };
  }
  if (error is TimeoutException) {
    return tr(en, 'Le serveur ne répond pas.', 'The server is not responding.');
  }
  if (error is SocketException || error is HttpException) {
    return tr(
      en,
      'Serveur injoignable. Vérifiez l’adresse et votre connexion.',
      'Cannot reach the server. Check the address and your connection.',
    );
  }
  if (error is FormatException) {
    return tr(
      en,
      'Réponse inattendue du serveur.',
      'Unexpected response from the server.',
    );
  }
  return tr(en, 'Une erreur est survenue.', 'Something went wrong.');
}
