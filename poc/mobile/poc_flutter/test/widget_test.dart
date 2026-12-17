import 'package:flutter_test/flutter_test.dart';

import 'package:poc_flutter/main.dart';

void main() {
  testWidgets('The PoC application displays its workflows', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const PocApp());

    expect(find.text('AREA - PoC Flutter'), findsOneWidget);
    expect(find.text('Mail reçu -> message Discord'), findsOneWidget);
    expect(find.text('Nouvelle issue GitHub -> tâche Notion'), findsOneWidget);
  });
}
