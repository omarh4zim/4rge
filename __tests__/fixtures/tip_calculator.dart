import 'package:flutter/material.dart';

void main() => runApp(const MyApp());

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(home: Home());
  }
}

class MyTextField extends StatelessWidget {
  final String hint;
  final void Function(String) onChanged;

  const MyTextField({required this.hint, required this.onChanged, super.key});

  @override
  Widget build(BuildContext context) {
    return TextField(
      decoration: InputDecoration(
        border: const OutlineInputBorder(),
        hintText: hint,
      ),
      onChanged: (text) {
        onChanged(text);
      },
    );
  }
}

class Home extends StatefulWidget {
  const Home({super.key});

  @override
  State<Home> createState() => _HomeState();
}

class _HomeState extends State<Home> {
  String _text = '';
  double _bill = -1, _tip = -1;

  void updateBill(String value) {
    _bill = value.trim() == '' ? -1 : double.parse(value);
  }

  void updateTip(String value) {
    _tip = value.trim() == '' ? -1 : double.parse(value);
  }

  void calculate() {
    setState(() {
      if (_bill == -1 || _tip == -1) {
        _text = 'Please fill all fields';
      } else {
        _text = (_bill + _bill * _tip / 100).toString();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Tip Calculator')),
      body: Center(
        child: Column(
          children: [
            Text('Final amount: $_text'),
            MyTextField(hint: 'Bill amount', onChanged: updateBill),
            MyTextField(hint: 'Tip %', onChanged: updateTip),
            ElevatedButton(
              onPressed: () {
                calculate();
              },
              child: const Text('CALCULATE'),
            ),
          ],
        ),
      ),
    );
  }
}
