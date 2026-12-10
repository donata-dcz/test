// This is a basic Flutter widget test.
//
// To perform an interaction with a widget in your test, use the WidgetTester
// utility in the flutter_test package. For example, you can send tap and scroll
// gestures. You can also use WidgetTester to find child widgets in the widget
// tree, read text, and verify that the values of widget properties are correct.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:mobile/area_app.dart';

void main() {
  testWidgets('sign in opens the workflow dashboard', (tester) async {
    await tester.pumpWidget(const AreaApp());

    await tester.enterText(
      find.byKey(const ValueKey('email-input')),
      'demo@area.test',
    );
    await tester.enterText(
      find.byKey(const ValueKey('password-input')),
      'Password123!',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pumpAndSettle();

    expect(find.text('Mes workflows'), findsWidgets);
    expect(find.text('5 workflows, dont 4 actifs'), findsOneWidget);
    expect(find.text('Factures Gmail vers Drive'), findsOneWidget);
  });

  testWidgets('registration leads to email confirmation', (tester) async {
    await tester.pumpWidget(const AreaApp());
    await tester.tap(find.byKey(const ValueKey('create-account-link')));
    await tester.pumpAndSettle();

    await tester.enterText(
      find.byKey(const ValueKey('username-input')),
      'Deniz',
    );
    await tester.enterText(
      find.byKey(const ValueKey('register-email-input')),
      'deniz@area.test',
    );
    await tester.enterText(
      find.byKey(const ValueKey('register-password-input')),
      'Password123!',
    );
    await tester.tap(find.byKey(const ValueKey('register-button')));
    await tester.pumpAndSettle();

    expect(find.text('Confirmez votre email'), findsOneWidget);
    expect(find.textContaining('deniz@area.test'), findsOneWidget);
  });

  Future<void> signIn(WidgetTester tester) async {
    await tester.pumpWidget(const AreaApp());
    await tester.enterText(
      find.byKey(const ValueKey('email-input')),
      'demo@area.test',
    );
    await tester.enterText(
      find.byKey(const ValueKey('password-input')),
      'Password123!',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in-button')));
    await tester.pumpAndSettle();
  }

  testWidgets('bottom navigation reaches the history destination', (
    tester,
  ) async {
    await signIn(tester);

    await tester.tap(find.text('Historique'));
    await tester.pumpAndSettle();

    expect(
      find.text('Chaque exécution de vos workflows, conservée 30 jours.'),
      findsOneWidget,
    );
  });

  testWidgets('settings switch the interface to English and to dark', (
    tester,
  ) async {
    await signIn(tester);

    await tester.tap(find.text('Paramètres'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('English'));
    await tester.pumpAndSettle();
    expect(find.text('Sign out'), findsOneWidget);

    await tester.tap(find.text('Dark'));
    await tester.pumpAndSettle();
    final app = tester.widget<MaterialApp>(find.byType(MaterialApp));
    expect(app.themeMode, ThemeMode.dark);
  });
}
