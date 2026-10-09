import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: GreeterPage()));

class GreeterPage extends StatefulWidget {
  const GreeterPage({super.key});

  @override
  State<GreeterPage> createState() => _GreeterPageState();
}

class _GreeterPageState extends State<GreeterPage> {
  String name = '';
  String greeting = '';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            TextField(
              decoration: const InputDecoration(hintText: 'Your name'),
              onChanged: (text) {
                name = text;
              },
            ),
            ElevatedButton(
              onPressed: () {
                setState(() {
                  greeting = 'Hello, $name!';
                });
              },
              child: const Text('Greet'),
            ),
            Text(greeting),
          ],
        ),
      ),
    );
  }
}
