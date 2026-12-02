import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ecole_ai_mobile/main.dart';

void main() {
  testWidgets('Affiche la barre d’application Ecole_AI en Dinars DA et les 3 onglets', (WidgetTester tester) async {
    await tester.pumpWidget(const EcoleAiApp());
    expect(find.textContaining('Ecole_AI'), findsOneWidget);
    expect(find.text('Catalogue DA'), findsOneWidget);
    expect(find.text('Panier'), findsOneWidget);
    expect(find.text('Mon Statut'), findsOneWidget);
  });
}
