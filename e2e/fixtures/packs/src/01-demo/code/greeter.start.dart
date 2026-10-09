import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: GreeterPage()));

class GreeterPage extends StatefulWidget {
  const GreeterPage({super.key});

  @override
  State<GreeterPage> createState() => _GreeterPageState();
}

class _GreeterPageState extends State<GreeterPage> {
  // TODO: keep the typed name and the greeting here

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: Center(child: Text('Build the greeter here')),
    );
  }
}
