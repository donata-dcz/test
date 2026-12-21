import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/app/area_app.dart';
import 'package:mobile/data/backend.dart';
import 'package:mobile/features/home/bottom_bar.dart';
import 'package:mobile/features/settings/settings_page.dart';

/// Screen-level tests on the in-memory demo backend. They never reach the
/// network and never depend on a hard-wired account in the release app.
void main() {
  Widget buildApp(DemoBackend backend) =>
      AreaApp(
        backendFactory: (address, session) => backend,
        splashDuration: Duration.zero,
      );

  Finder navTab(String label) => find.descendant(
    of: find.byType(AreaBottomBar),
    matching: find.text(label),
  );

  Future<void> signIn(WidgetTester tester) async {
    await tester.enterText(find.byType(TextFormField).at(0), 'demo@area.test');
    await tester.enterText(find.byType(TextFormField).at(1), 'Password123!');
    await tester.tap(find.widgetWithText(FilledButton, 'Sign in'));
    await tester.pumpAndSettle();
  }

  testWidgets('AreaApp talks to the real server unless a factory is given', (
    tester,
  ) async {
    expect(const AreaApp().backendFactory, same(ApiBackend.create));
  });

  testWidgets('the offline demo accepts any account and needs no server', (
    tester,
  ) async {
    await tester.pumpWidget(AreaApp(
        backendFactory: DemoBackend.createOpen,
        splashDuration: Duration.zero,
      ));
    await tester.pumpAndSettle();

    await tester.enterText(
      find.byType(TextFormField).at(0),
      'someone@example.com',
    );
    await tester.enterText(find.byType(TextFormField).at(1), 'any-password');
    await tester.tap(find.widgetWithText(FilledButton, 'Sign in'));
    await tester.pumpAndSettle();

    expect(find.text('My workflows'), findsOneWidget);
    expect(find.text('Factures Gmail vers Drive'), findsWidgets);
  });

  testWidgets(
    'wrong credentials show an error and stay on the sign-in screen',
    (tester) async {
      await tester.pumpWidget(buildApp(DemoBackend()));
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byType(TextFormField).at(0),
        'someone@example.com',
      );
      await tester.enterText(
        find.byType(TextFormField).at(1),
        'wrong-password',
      );
      await tester.tap(find.widgetWithText(FilledButton, 'Sign in'));
      await tester.pumpAndSettle();

      expect(find.text('Invalid credentials.'), findsOneWidget);
      expect(find.text('My workflows'), findsNothing);
    },
  );

  testWidgets('invalid form fields are reported before any request', (
    tester,
  ) async {
    await tester.pumpWidget(buildApp(DemoBackend()));
    await tester.pumpAndSettle();

    await tester.tap(find.widgetWithText(FilledButton, 'Sign in'));
    await tester.pumpAndSettle();

    expect(find.text('Enter a valid email address.'), findsOneWidget);
    expect(find.text('Enter your password.'), findsOneWidget);
  });

  testWidgets('the language can be switched on the sign-in screen', (
    tester,
  ) async {
    await tester.pumpWidget(buildApp(DemoBackend()));
    await tester.pumpAndSettle();

    await tester.tap(find.text('FR'));
    await tester.pumpAndSettle();

    expect(find.text('Connexion'), findsWidgets);
    expect(find.widgetWithText(FilledButton, 'Se connecter'), findsOneWidget);
  });

  testWidgets('an invalid server address is refused with a clear message', (
    tester,
  ) async {
    await tester.pumpWidget(buildApp(DemoBackend()));
    await tester.pumpAndSettle();

    final changeAddress = find.text('Change address');
    await tester.ensureVisible(changeAddress);
    await tester.tap(changeAddress);
    await tester.pumpAndSettle();

    await tester.enterText(
      find.byType(TextFormField).last,
      'ftp://example.com',
    );

    await tester.tap(find.widgetWithText(FilledButton, 'Save'));
    await tester.pumpAndSettle();

    expect(find.text('Use http or https.'), findsOneWidget);
  });

  testWidgets('the server address is a full screen with a back link', (
    tester,
  ) async {
    await tester.pumpWidget(buildApp(DemoBackend()));
    await tester.pumpAndSettle();

    final changeAddress = find.text('Change address');
    await tester.ensureVisible(changeAddress);
    await tester.tap(changeAddress);
    await tester.pumpAndSettle();

    expect(find.text('Server'), findsOneWidget);
    expect(find.text('Sign in'), findsOneWidget);
    expect(find.widgetWithText(FilledButton, 'Save'), findsOneWidget);

    await tester.tap(find.widgetWithText(TextButton, 'Sign in'));
    await tester.pumpAndSettle();

    expect(find.widgetWithText(FilledButton, 'Sign in'), findsOneWidget);
  });

  testWidgets('the sign-in screen links to account creation', (tester) async {
    await tester.pumpWidget(buildApp(DemoBackend()));
    await tester.pumpAndSettle();

    expect(find.text('No account yet?'), findsOneWidget);

    await tester.tap(find.widgetWithText(TextButton, 'Create an account'));
    await tester.pumpAndSettle();

    expect(find.text('Already have an account?'), findsOneWidget);
  });

  testWidgets('a workflow shows its read-only structure', (tester) async {
    await tester.pumpWidget(buildApp(DemoBackend()));
    await tester.pumpAndSettle();

    await signIn(tester);

    final workflow = find.text('Factures Gmail vers Drive').first;
    await tester.ensureVisible(workflow);
    await tester.tap(workflow);
    await tester.pumpAndSettle();

    expect(find.text('Structure (read only)'), findsOneWidget);
    expect(find.text('Event'), findsOneWidget);
    expect(find.text('Gmail'), findsOneWidget);
  });

  testWidgets('sign in shows the workflows loaded from the backend', (
    tester,
  ) async {
    await tester.pumpWidget(buildApp(DemoBackend()));
    await tester.pumpAndSettle();

    await signIn(tester);

    expect(find.text('My workflows'), findsOneWidget);
    expect(find.text('Factures Gmail vers Drive'), findsWidgets);
    expect(find.byType(Switch), findsNWidgets(3));
  });

  testWidgets('disabling a workflow is sent to the backend and shown', (
    tester,
  ) async {
    final backend = DemoBackend();

    await tester.pumpWidget(buildApp(backend));
    await tester.pumpAndSettle();

    await signIn(tester);

    expect(tester.widget<Switch>(find.byType(Switch).first).value, isTrue);

    await tester.tap(find.byType(Switch).first);
    await tester.pumpAndSettle();

    expect(tester.widget<Switch>(find.byType(Switch).first).value, isFalse);

    final stored = await backend.workflows();
    expect(stored.first.enabled, isFalse);
  });

  testWidgets('history can be filtered to failures', (tester) async {
    await tester.pumpWidget(buildApp(DemoBackend()));
    await tester.pumpAndSettle();

    await signIn(tester);

    await tester.tap(navTab('History'));
    await tester.pumpAndSettle();

    expect(find.text('Issue ouverte'), findsOneWidget);
    expect(find.text('Nouveau mail avec pièce jointe'), findsOneWidget);

    await tester.tap(find.text('Failures'));
    await tester.pumpAndSettle();

    expect(find.text('Issue ouverte'), findsOneWidget);
    expect(find.text('Nouveau mail avec pièce jointe'), findsNothing);
  });

  testWidgets('signing out returns to the sign-in screen', (tester) async {
    await tester.pumpWidget(buildApp(DemoBackend()));
    await tester.pumpAndSettle();

    await signIn(tester);

    await tester.tap(navTab('Settings'));
    await tester.pumpAndSettle();

    // Retrieve the Settings page's own scrollable list.
    final settingsList = find.descendant(
      of: find.byType(SettingsPage),
      matching: find.byType(ListView),
    );

    expect(settingsList, findsOneWidget);

    // Scroll down so the sign-out button is built.
    await tester.drag(settingsList, const Offset(0, -1000));
    await tester.pumpAndSettle();

    final signOutButton = find.text('Sign out');

    expect(signOutButton, findsOneWidget);

    await tester.ensureVisible(signOutButton);
    await tester.tap(signOutButton);
    await tester.pumpAndSettle();

    expect(find.text('Sign out?'), findsOneWidget);

    await tester.tap(find.widgetWithText(FilledButton, 'Sign out'));
    await tester.pumpAndSettle();

    expect(find.widgetWithText(FilledButton, 'Sign in'), findsOneWidget);
  });

  group('accessibility guidelines', () {
    testWidgets('sign-in: tap targets are large enough and labelled', (
      tester,
    ) async {
      final handle = tester.ensureSemantics();

      await tester.pumpWidget(buildApp(DemoBackend()));
      await tester.pumpAndSettle();

      await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
      await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));

      handle.dispose();
    });

    testWidgets('workflows: tap targets are large enough and labelled', (
      tester,
    ) async {
      final handle = tester.ensureSemantics();

      await tester.pumpWidget(buildApp(DemoBackend()));
      await tester.pumpAndSettle();

      await signIn(tester);

      await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
      await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));

      handle.dispose();
    });
  });
}
