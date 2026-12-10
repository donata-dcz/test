import 'package:flutter/material.dart';

void main() => runApp(const PocApp());

class PocApp extends StatelessWidget {
  const PocApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'AREA PoC',
      theme: ThemeData(colorSchemeSeed: Colors.blue, useMaterial3: true),
      home: const HomePage(),
    );
  }
}

class Workflow {
  final String name;
  final String description;
  bool enabled;

  Workflow(this.name, this.description, {this.enabled = true});
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  // Données en dur : pas besoin de serveur pour la démo.
  final List<Workflow> _workflows = [
    Workflow('Mail reçu -> message Discord',
        'Prévient sur Discord quand un mail important arrive'),
    Workflow('Nouvelle issue GitHub -> tâche Notion',
        'Crée une tâche pour chaque issue assignée à moi'),
    Workflow('Fichier ajouté sur Drive -> notification',
        'Envoie une notif quand un fichier est partagé', enabled: false),
    Workflow('Échéance proche -> rappel par mail',
        'Rappelle les deadlines 24h à l’avance'),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('AREA - PoC Flutter')),
      body: ListView.builder(
        padding: const EdgeInsets.all(8),
        itemCount: _workflows.length,
        itemBuilder: (_, i) {
          final w = _workflows[i];
          return Card(
            child: SwitchListTile(
              title: Text(w.name),
              subtitle: Text(w.description),
              value: w.enabled,
              onChanged: (v) => setState(() => w.enabled = v),
            ),
          );
        },
      ),
    );
  }
}