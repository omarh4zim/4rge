/**
 * Sandbox starter templates (doc 13 §3). App fixtures, not course content.
 * Each one must compile cleanly with the real compiler: run scripts/check-templates.mjs
 * after editing a template or upgrading the pin.
 */

export type Template = {
  id: string;
  name: string;
  description: string;
  code: string;
};

const COUNTER = `import 'package:flutter/material.dart';

void main() => runApp(const CounterApp());

class CounterApp extends StatelessWidget {
  const CounterApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Counter',
      theme: ThemeData(colorSchemeSeed: Colors.blue),
      home: const CounterPage(),
    );
  }
}

class CounterPage extends StatefulWidget {
  const CounterPage({super.key});

  @override
  State<CounterPage> createState() => _CounterPageState();
}

class _CounterPageState extends State<CounterPage> {
  int _count = 0;

  void _increment() {
    setState(() => _count++);
    print('count=$_count');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Counter')),
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('You pressed the button this many times:'),
            Text('$_count', style: Theme.of(context).textTheme.displayMedium),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: _increment,
        tooltip: 'Increment',
        child: const Icon(Icons.add),
      ),
    );
  }
}
`;

const TODO = `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: TodoPage()));

class TodoPage extends StatefulWidget {
  const TodoPage({super.key});

  @override
  State<TodoPage> createState() => _TodoPageState();
}

class _TodoPageState extends State<TodoPage> {
  final _controller = TextEditingController();
  final _todos = <({String title, bool done})>[];

  void _add() {
    final text = _controller.text.trim();
    if (text.isEmpty) return;
    setState(() => _todos.add((title: text, done: false)));
    _controller.clear();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('To-do list')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _controller,
                    decoration: const InputDecoration(hintText: 'What needs doing?'),
                    onSubmitted: (_) => _add(),
                  ),
                ),
                IconButton(onPressed: _add, icon: const Icon(Icons.add)),
              ],
            ),
          ),
          Expanded(
            child: ListView.builder(
              itemCount: _todos.length,
              itemBuilder: (context, i) {
                final todo = _todos[i];
                return CheckboxListTile(
                  title: Text(
                    todo.title,
                    style: TextStyle(
                      decoration: todo.done ? TextDecoration.lineThrough : null,
                    ),
                  ),
                  value: todo.done,
                  onChanged: (v) => setState(
                    () => _todos[i] = (title: todo.title, done: v ?? false),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
`;

const NAVIGATION = `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: HomePage()));

class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Home')),
      body: Center(
        child: FilledButton(
          onPressed: () {
            Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const DetailsPage(name: 'Flutter')),
            );
          },
          child: const Text('Open details'),
        ),
      ),
    );
  }
}

class DetailsPage extends StatelessWidget {
  const DetailsPage({super.key, required this.name});

  final String name;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Details')),
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text('Hello, $name!', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 16),
            OutlinedButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('Go back'),
            ),
          ],
        ),
      ),
    );
  }
}
`;

const FORM = `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: SignUpPage()));

class SignUpPage extends StatefulWidget {
  const SignUpPage({super.key});

  @override
  State<SignUpPage> createState() => _SignUpPageState();
}

class _SignUpPageState extends State<SignUpPage> {
  final _formKey = GlobalKey<FormState>();
  String _email = '';

  void _submit() {
    if (_formKey.currentState!.validate()) {
      _formKey.currentState!.save();
      print('Signed up: $_email');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Welcome, $_email!')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Sign up')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            children: [
              TextFormField(
                decoration: const InputDecoration(labelText: 'Email'),
                keyboardType: TextInputType.emailAddress,
                validator: (v) =>
                    v != null && v.contains('@') ? null : 'Enter a valid email',
                onSaved: (v) => _email = v ?? '',
              ),
              TextFormField(
                decoration: const InputDecoration(labelText: 'Password'),
                obscureText: true,
                validator: (v) =>
                    v != null && v.length >= 8 ? null : 'At least 8 characters',
              ),
              const SizedBox(height: 24),
              FilledButton(onPressed: _submit, child: const Text('Create account')),
            ],
          ),
        ),
      ),
    );
  }
}
`;

const GRID = `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: GalleryPage()));

class GalleryPage extends StatelessWidget {
  const GalleryPage({super.key});

  static const _colors = [
    Colors.red, Colors.orange, Colors.amber, Colors.green,
    Colors.teal, Colors.blue, Colors.indigo, Colors.purple,
    Colors.pink, Colors.brown, Colors.cyan, Colors.lime,
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Gallery')),
      body: GridView.builder(
        padding: const EdgeInsets.all(8),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 3,
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
        ),
        itemCount: _colors.length,
        itemBuilder: (context, i) => InkWell(
          onTap: () => print('Tapped tile $i'),
          child: Container(
            color: _colors[i],
            alignment: Alignment.center,
            child: Text('$i', style: const TextStyle(color: Colors.white, fontSize: 24)),
          ),
        ),
      ),
    );
  }
}
`;

const DART_CONSOLE = `// A Dart console program: no Flutter import, so it runs without a phone
// and print() goes to the console.

void main() {
  final scores = {'Ada': 92, 'Linus': 78, 'Grace': 88};

  scores.forEach((name, score) {
    print('$name scored $score (\${grade(score)})');
  });

  final average = scores.values.reduce((a, b) => a + b) / scores.length;
  print('Class average: \${average.toStringAsFixed(1)}');
}

String grade(int score) {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  return 'try again';
}
`;

export const TEMPLATES: Template[] = [
  {
    id: 'counter',
    name: 'Counter',
    description: 'The classic: a button that counts.',
    code: COUNTER,
  },
  {
    id: 'todo',
    name: 'Todo list',
    description: 'Add and tick off items.',
    code: TODO,
  },
  {
    id: 'navigation',
    name: 'Two-page navigation',
    description: 'Push and pop a second screen.',
    code: NAVIGATION,
  },
  {
    id: 'form',
    name: 'Form with validation',
    description: 'Fields that check their input.',
    code: FORM,
  },
  {
    id: 'grid',
    name: 'Grid gallery',
    description: 'A grid of tappable tiles.',
    code: GRID,
  },
  {
    id: 'dart',
    name: 'Dart console',
    description: 'Plain Dart, output in the console.',
    code: DART_CONSOLE,
  },
];

export const DEFAULT_TEMPLATE = TEMPLATES[0];

export function templateById(
  id: string | null | undefined
): Template | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
