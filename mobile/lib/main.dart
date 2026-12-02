import 'dart:convert';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

void main() {
  runApp(const EcoleAiApp());
}

String resolveApiBaseUrl() {
  if (!kIsWeb && Platform.isAndroid) {
    return 'http://10.0.2.2:4000/api';
  }
  return 'http://localhost:4000/api';
}

class EcoleAiApp extends StatelessWidget {
  const EcoleAiApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Ecole_AI Mobile',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF1D61D2),
          primary: const Color(0xFF1D61D2),
          secondary: const Color(0xFF00A896),
        ),
        useMaterial3: true,
      ),
      home: const HomeScreen(),
    );
  }
}

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _tabIndex = 0;
  List<dynamic> _offers = [];
  List<dynamic> _students = [];
  final List<dynamic> _cart = [];
  Map<String, dynamic>? _accessStatus;
  String? _selectedStudentId;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final base = resolveApiBaseUrl();
      final offersRes = await http.get(Uri.parse('$base/catalogue/offers'));
      final usersRes = await http.get(Uri.parse('$base/users?role=ETUDIANT'));

      if (offersRes.statusCode == 200 && usersRes.statusCode == 200) {
        final offers = jsonDecode(offersRes.body) as List<dynamic>;
        final students = jsonDecode(usersRes.body) as List<dynamic>;
        setState(() {
          _offers = offers;
          _students = students;
          if (students.isNotEmpty) {
            _selectedStudentId ??= students.first['id'] as String;
          }
        });
        if (_selectedStudentId != null) {
          await _loadAccess(_selectedStudentId!);
        }
      } else {
        setState(() => _error = 'API Gateway indisponible');
      }
    } catch (e) {
      setState(() => _error = 'Connexion impossible à API Gateway ($e)');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _loadAccess(String studentId) async {
    try {
      final base = resolveApiBaseUrl();
      final res = await http.get(Uri.parse('$base/enrollments/student/$studentId/access'));
      if (res.statusCode == 200) {
        setState(() => _accessStatus = jsonDecode(res.body) as Map<String, dynamic>);
      }
    } catch (_) {}
  }

  Future<void> _submitCart() async {
    if (_cart.isEmpty || _selectedStudentId == null) return;
    final base = resolveApiBaseUrl();
    final res = await http.post(
      Uri.parse('$base/enrollments'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'studentId': _selectedStudentId,
        'offerIds': _cart.map((e) => e['id']).toList(),
        'paymentMode': 'COMPTANT',
      }),
    );
    if (res.statusCode == 200 || res.statusCode == 201) {
      setState(() => _cart.clear());
      await _loadAccess(_selectedStudentId!);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Inscription pédagogique enregistrée ! En attente de validation.')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final totalDa = _cart.fold<int>(0, (sum, item) => sum + (item['priceDa'] as int));

    return Scaffold(
      appBar: AppBar(
        backgroundColor: const Color(0xFF1A2E3B),
        foregroundColor: Colors.white,
        title: const Text('Ecole_AI • Sidi Bel Abbès (DA)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 17)),
        actions: [
          IconButton(onPressed: _loadData, icon: const Icon(Icons.refresh)),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Padding(padding: const EdgeInsets.all(20), child: Text(_error!, textAlign: TextAlign.center)))
              : IndexedStack(
                  index: _tabIndex,
                  children: [
                    // Tab 0: Catalogue en Dinars DA
                    ListView.builder(
                      padding: const EdgeInsets.all(14),
                      itemCount: _offers.length,
                      itemBuilder: (_, idx) {
                        final o = _offers[idx];
                        final inCart = _cart.any((c) => c['id'] == o['id']);
                        return Card(
                          margin: const EdgeInsets.only(bottom: 12),
                          child: Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Chip(label: Text('${o['offerKind']} • ${o['levelCode']}')),
                                    Text('${o['priceDa']} DA',
                                        style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: Color(0xFF1D61D2))),
                                  ],
                                ),
                                const SizedBox(height: 6),
                                Text(o['title'] ?? '', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
                                const SizedBox(height: 4),
                                Text(o['description'] ?? '', style: TextStyle(fontSize: 12, color: Colors.grey[700])),
                                const SizedBox(height: 10),
                                Align(
                                  alignment: Alignment.centerRight,
                                  child: FilledButton(
                                    onPressed: () {
                                      setState(() {
                                        if (inCart) {
                                          _cart.removeWhere((c) => c['id'] == o['id']);
                                        } else {
                                          _cart.add(o);
                                        }
                                      });
                                    },
                                    child: Text(inCart ? 'Dans le panier ✓' : '+ Ajouter'),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),

                    // Tab 1: Panier
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text('Panier Pédagogique (DA)', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 10),
                          Expanded(
                            child: _cart.isEmpty
                                ? const Center(child: Text('Votre panier est vide.'))
                                : ListView.builder(
                                    itemCount: _cart.length,
                                    itemBuilder: (_, i) => ListTile(
                                      title: Text(_cart[i]['title']),
                                      subtitle: Text('${_cart[i]['priceDa']} DA'),
                                      trailing: IconButton(
                                        icon: const Icon(Icons.delete, color: Colors.red),
                                        onPressed: () => setState(() => _cart.removeAt(i)),
                                      ),
                                    ),
                                  ),
                          ),
                          Text('Total : $totalDa DA', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 10),
                          FilledButton(
                            onPressed: _cart.isEmpty ? null : _submitCart,
                            child: const Text('Valider l’Inscription Pédagogique'),
                          ),
                        ],
                      ),
                    ),

                    // Tab 2: Statut & Matrice 4 Statuts (F02.6)
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          if (_students.isNotEmpty)
                            DropdownButton<String>(
                              value: _selectedStudentId,
                              isExpanded: true,
                              items: _students
                                  .map((s) => DropdownMenuItem<String>(
                                        value: s['id'] as String,
                                        child: Text('${s['firstName']} ${s['lastName']} (@${s['pseudo']})'),
                                      ))
                                  .toList(),
                              onChanged: (val) {
                                if (val != null) {
                                  setState(() => _selectedStudentId = val);
                                  _loadAccess(val);
                                }
                              },
                            ),
                          const SizedBox(height: 16),
                          if (_accessStatus != null)
                            Card(
                              color: (_accessStatus!['accessGranted'] == true) ? Colors.green[50] : Colors.red[50],
                              child: Padding(
                                padding: const EdgeInsets.all(16),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      (_accessStatus!['accessGranted'] == true)
                                          ? 'ACCÈS AUTORISÉ ✅'
                                          : 'ACCÈS BLOQUÉ ⛔',
                                      style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
                                    ),
                                    const SizedBox(height: 6),
                                    Text('Statut : ${_accessStatus!['accessStatus']}'),
                                    const SizedBox(height: 6),
                                    Text(_accessStatus!['reason'] ?? ''),
                                  ],
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tabIndex,
        onDestinationSelected: (i) => setState(() => _tabIndex = i),
        destinations: [
          const NavigationDestination(icon: Icon(Icons.school), label: 'Catalogue DA'),
          NavigationDestination(icon: Badge(label: Text('${_cart.length}'), child: const Icon(Icons.shopping_cart)), label: 'Panier'),
          const NavigationDestination(icon: Icon(Icons.verified_user), label: 'Mon Statut'),
        ],
      ),
    );
  }
}
