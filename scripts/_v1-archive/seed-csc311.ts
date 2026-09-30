import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { resolve } from 'path';

const envFile = fs.readFileSync(resolve(process.cwd(), '.env.local'), 'utf-8');
envFile.split('\n').forEach(line => {
  const match = line.replace('\r', '').match(/^([^#=]+)=(.*)$/);
  if (match) process.env[match[1].trim()] = match[2].trim();
});

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function main() {
  console.log('Seeding CSC 311 Curriculum...');

  // 1. Create or Verify Course Record (Class)
  const classId = '00000000-0000-0000-0000-000000000001';
  const { error: classErr } = await supabase.from('classes').upsert({
    id: classId,
    name: 'CSC 311: Mobile Application Programming',
    join_code: 'CSC311'
  });
  if (classErr) {
    console.error('Failed to upsert class:', classErr);
    return;
  }
  console.log('Class CSC311 verified.');

  // 2. Define Quests
  const quests = [
    // MODULE 1
    {
      id: '00000000-0000-0000-0000-000000000101',
      slug: 'even-number-accumulator',
      title: 'Even Number Accumulator',
      description: 'Implement int sumEvens(int m, int n) which returns the sum of all even numbers between m and n inclusive using the modulo operator %.',
      module: 'Dart Fundamentals & Functions',
      order_in_module: 1,
      xp_bounty: 20,
      track: 'A',
      starter_code: `int sumEvens(int m, int n) {\n  // TODO: Implement the sum of all even numbers between m and n\n  return 0;\n}`,
      instructions_md: `# Task: Even Number Accumulator\n\nImplement \`int sumEvens(int m, int n)\` which returns the sum of all even numbers between m and n inclusive using the modulo operator \`%\`.\n\nHandle null input or negative ranges safely.`,
      test_code: `import 'package:test/test.dart';\nimport '../lib/solution.dart';\n\nvoid main() {\n  test('sumEvens(10, 20)', () {\n    expect(sumEvens(10, 20), equals(90));\n  });\n  test('sumEvens(7, 11)', () {\n    expect(sumEvens(7, 11), equals(18));\n  });\n}`,
    },
    {
      id: '00000000-0000-0000-0000-000000000102',
      slug: 'parameters-arrow-functions',
      title: 'Parameters & Arrow Functions',
      description: 'Implement calculateTotal and formatStudent using optional positional and named parameters with arrow syntax.',
      module: 'Dart Fundamentals & Functions',
      order_in_module: 2,
      xp_bounty: 30,
      track: 'A',
      starter_code: `double calculateTotal(double price, [int quantity = 1]) => 0.0;\n\nString formatStudent({required String name, int level = 1, String major = 'CS'}) => '';`,
      instructions_md: `# Task: Parameters & Arrow Functions\n\nImplement \`double calculateTotal(double price, [int quantity = 1])\` using arrow syntax.\n\nAlso implement \`String formatStudent({required String name, int level = 1, String major = 'CS'})\`.`,
      test_code: `import 'package:test/test.dart';\nimport '../lib/solution.dart';\n\nvoid main() {\n  test('calculateTotal defaults', () {\n    expect(calculateTotal(10.5), equals(10.5));\n    expect(calculateTotal(10.5, 2), equals(21.0));\n  });\n  test('formatStudent named params', () {\n    expect(formatStudent(name: 'Ali'), contains('Ali'));\n    expect(formatStudent(name: 'Ali', major: 'SE'), contains('SE'));\n  });\n}`,
    },
    {
      id: '00000000-0000-0000-0000-000000000103',
      slug: 'higher-order-functions',
      title: 'Higher-Order Functions & Callbacks',
      description: 'Implement apply() that takes a function as a parameter, and a square() arrow function.',
      module: 'Dart Fundamentals & Functions',
      order_in_module: 3,
      xp_bounty: 40,
      track: 'A',
      starter_code: `int apply(int x, int Function(int) operation) {\n  return 0;\n}\n\nint square(int x) => 0;`,
      instructions_md: `# Task: Higher-Order Functions\n\nImplement \`int apply(int x, int Function(int) operation)\`.\nWrite an arrow function \`int square(int x) => x * x\`.`,
      test_code: `import 'package:test/test.dart';\nimport '../lib/solution.dart';\n\nvoid main() {\n  test('apply with square', () {\n    expect(apply(5, square), equals(25));\n  });\n  test('apply with inline callback', () {\n    expect(apply(5, (x) => x + 10), equals(15));\n  });\n}`,
    },
    // MODULE 2
    {
      id: '00000000-0000-0000-0000-000000000201',
      slug: 'collection-filtering',
      title: 'Collection Filtering (Lists & Sets)',
      description: 'Implement list filtering using getPassed and isPassed.',
      module: 'Collections & Data Structures',
      order_in_module: 4,
      xp_bounty: 30,
      track: 'A',
      starter_code: `bool isPassed(int grade) => false;\n\nList<int> getPassed(List<int> grades) {\n  return [];\n}`,
      instructions_md: `# Task: Collection Filtering\n\nImplement \`bool isPassed(int grade) => grade >= 60;\`\nImplement \`List<int> getPassed(List<int> grades)\` to return only passed grades.`,
      test_code: `import 'package:test/test.dart';\nimport '../lib/solution.dart';\n\nvoid main() {\n  test('filters passed grades', () {\n    expect(getPassed([45, 70, 80, 55, 90]), equals([70, 80, 90]));\n  });\n}`,
    },
    {
      id: '00000000-0000-0000-0000-000000000202',
      slug: 'session-intersections',
      title: 'Session Intersections & Maps',
      description: 'Find students who attended both sessions and have high points.',
      module: 'Collections & Data Structures',
      order_in_module: 5,
      xp_bounty: 50,
      track: 'A',
      starter_code: `List<String> getHighPointStudents(Set<String> both, Map<String, int> points) {\n  return [];\n}`,
      instructions_md: `# Task: Session Intersections\n\nExtract unique attendees who attended both sessions via \`Set.intersection()\` and return a list of students with 80+ points using \`getHighPointStudents(Set<String> both, Map<String, int> points)\`.`,
      test_code: `import 'package:test/test.dart';\nimport '../lib/solution.dart';\n\nvoid main() {\n  test('finds high point students in both', () {\n    Set<String> s1 = {'Ali', 'Sara', 'Omar', 'Maya'};\n    Set<String> s2 = {'Ali', 'Sara', 'Lina', 'Maya'};\n    Map<String, int> pts = {'Ali': 85, 'Sara': 90, 'Omar': 60, 'Lina': 95, 'Maya': 80};\n    var both = s1.intersection(s2);\n    var result = getHighPointStudents(both, pts);\n    expect(result.contains('Ali'), isTrue);\n    expect(result.contains('Sara'), isTrue);\n    expect(result.contains('Maya'), isTrue);\n    expect(result.contains('Lina'), isFalse);\n  });\n}`,
    },
    // MODULE 3
    {
      id: '00000000-0000-0000-0000-000000000301',
      slug: 'classes-encapsulation',
      title: 'Classes, Encapsulation & Named Constructors',
      description: 'Build a Circle class with validation, getters, and named constructors.',
      module: 'Object-Oriented Dart',
      order_in_module: 6,
      xp_bounty: 50,
      track: 'A',
      starter_code: `class Circle {\n  double _radius = 0;\n\n  Circle(double radius) {\n    this.radius = radius;\n  }\n\n  Circle.small() {\n    _radius = 1;\n  }\n\n  double get radius => _radius;\n  set radius(double value) => _radius = value > 0 ? value : 0;\n\n  double getArea() => 3.14159 * _radius * _radius;\n\n  @override\n  String toString() => 'Circle($_radius)';\n}`,
      instructions_md: `# Task: Encapsulation\n\nBuild \`Circle\` with private \`_radius\`, getter/setter validating \`radius > 0\` (default to 0), method \`double getArea()\`, named constructor \`Circle.small()\`, and \`@override String toString()\`.`,
      test_code: `import 'package:test/test.dart';\nimport '../lib/solution.dart';\n\nvoid main() {\n  test('validates radius', () {\n    var c = Circle(-5);\n    expect(c.radius, equals(0));\n    c.radius = 10;\n    expect(c.radius, equals(10));\n  });\n  test('named constructor small', () {\n    var c = Circle.small();\n    expect(c.radius, equals(1));\n  });\n}`,
    },
    {
      id: '00000000-0000-0000-0000-000000000302',
      slug: 'class-inheritance',
      title: 'Class Inheritance (Vehicle & Car)',
      description: 'Create Vehicle and Car classes demonstrating inheritance.',
      module: 'Object-Oriented Dart',
      order_in_module: 7,
      xp_bounty: 60,
      track: 'A',
      starter_code: `class Vehicle {\n  String brand;\n  Vehicle(this.brand);\n}\n\nclass Car extends Vehicle {\n  double _speed = 0;\n  Car(String brand) : super(brand);\n  Car.stopped(String brand) : super(brand);\n\n  double get speed => _speed;\n  set speed(double s) => _speed = s;\n\n  @override\n  String toString() => '$brand - $_speed km/h';\n}`,
      instructions_md: `# Task: Inheritance\n\nCreate \`Vehicle(this.brand)\`. Create \`Car extends Vehicle\` with private \`_speed\`, normal constructor calling \`super(brand)\`, named constructor \`Car.stopped(String brand)\`, getter/setter for \`speed\`, and \`toString()\` returning \`"$brand - $_speed km/h"\`.`,
      test_code: `import 'package:test/test.dart';\nimport '../lib/solution.dart';\n\nvoid main() {\n  test('Car inherits Vehicle', () {\n    var c = Car('Toyota');\n    expect(c.brand, equals('Toyota'));\n  });\n  test('Car.stopped', () {\n    var c = Car.stopped('Honda');\n    expect(c.speed, equals(0));\n    expect(c.toString(), equals('Honda - 0.0 km/h'));\n  });\n}`,
    },
    {
      id: '00000000-0000-0000-0000-000000000303',
      slug: 'delivery-trip-engine',
      title: 'The DeliveryTrip Engine',
      description: 'Implement DeliveryTrip and helper functions for total costs and filtering.',
      module: 'Object-Oriented Dart',
      order_in_module: 8,
      xp_bounty: 100, // Boss
      track: 'A',
      starter_code: `class DeliveryTrip {\n  String destination;\n  double distance;\n  double deliveryFee;\n  DeliveryTrip(this.destination, this.distance, this.deliveryFee);\n  double totalCost() => deliveryFee + (distance * 0.5);\n}\n\nbool isLongTrip(DeliveryTrip trip) => trip.distance > 20;\n\nList<DeliveryTrip> findLongTrips(List<DeliveryTrip> trips) {\n  return trips.where(isLongTrip).toList();\n}\n\ndouble calculateTotalFees(List<DeliveryTrip> trips) {\n  return trips.fold(0, (sum, trip) => sum + trip.totalCost());\n}`,
      instructions_md: `# Boss Fight: DeliveryTrip Engine\n\nImplement \`DeliveryTrip(this.destination, double distance, this.deliveryFee)\`.\n\`totalCost() => deliveryFee + (distance * 0.5)\`.\nFunctions: \`isLongTrip\` (> 20 distance), \`findLongTrips\`, and \`calculateTotalFees\`.`,
      test_code: `import 'package:test/test.dart';\nimport '../lib/solution.dart';\n\nvoid main() {\n  test('DeliveryTrip logic', () {\n    var t1 = DeliveryTrip('A', 10, 5);\n    var t2 = DeliveryTrip('B', 30, 10);\n    expect(t1.totalCost(), equals(10.0));\n    expect(t2.totalCost(), equals(25.0));\n    expect(isLongTrip(t1), isFalse);\n    expect(isLongTrip(t2), isTrue);\n    expect(calculateTotalFees([t1, t2]), equals(35.0));\n  });\n}`,
    },
    // MODULE 4
    {
      id: '00000000-0000-0000-0000-000000000401',
      slug: 'first-widget-tree',
      title: 'The First Widget Tree',
      description: 'Build a MaterialApp with a Scaffold and Text.',
      module: 'Flutter UI Engine',
      order_in_module: 9,
      xp_bounty: 40,
      track: 'B',
      starter_code: `import 'package:flutter/material.dart';\n\nvoid main() => runApp(MyApp());\n\nclass MyApp extends StatelessWidget {\n  @override\n  Widget build(BuildContext context) {\n    return MaterialApp(\n      home: Scaffold(\n        appBar: AppBar(title: const Text('Home Page')),\n        body: const Center(child: Text('Hello World')),\n      ),\n    );\n  }\n}`,
      instructions_md: `# Task: First Widget Tree\n\nBuild \`MyApp\` returning \`MaterialApp\` with \`Scaffold\`, an \`AppBar\` with title "Home Page", and \`body: Center(child: Text('Hello World'))\`.`,
      test_code: `import 'package:flutter/material.dart';\nimport 'package:flutter_test/flutter_test.dart';\nimport '../lib/solution.dart';\n\nvoid main() {\n  testWidgets('Finds Home Page and Hello World text', (WidgetTester tester) async {\n    await tester.pumpWidget(MyApp());\n    expect(find.text('Home Page'), findsOneWidget);\n    expect(find.text('Hello World'), findsOneWidget);\n  });\n}`,
    },
    {
      id: '00000000-0000-0000-0000-000000000402',
      slug: 'custom-widgets-layouts',
      title: 'Reusable Custom Widgets & Layouts',
      description: 'Create a custom StatelessWidget inside a Column.',
      module: 'Flutter UI Engine',
      order_in_module: 10,
      xp_bounty: 60,
      track: 'B',
      starter_code: `import 'package:flutter/material.dart';\n\nvoid main() => runApp(MyApp());\n\nclass MyTextWidget extends StatelessWidget {\n  final String text;\n  const MyTextWidget({required this.text, super.key});\n  @override\n  Widget build(BuildContext context) {\n    return Text(text, style: const TextStyle(fontSize: 24, color: Colors.deepPurple));\n  }\n}\n\nclass MyApp extends StatelessWidget {\n  @override\n  Widget build(BuildContext context) {\n    return MaterialApp(\n      home: Scaffold(\n        body: Column(\n          children: const [\n            MyTextWidget(text: 'First'),\n            SizedBox(height: 16.0),\n            MyTextWidget(text: 'Second'),\n          ],\n        ),\n      ),\n    );\n  }\n}`,
      instructions_md: `# Task: Custom Widgets\n\nCreate custom \`StatelessWidget\` \`MyTextWidget({required this.text, super.key})\` rendering styled \`Text\`.\nBuild a screen laying out multiple instances vertically inside a \`Column\` separated by \`SizedBox(height: 16.0)\`.`,
      test_code: `import 'package:flutter/material.dart';\nimport 'package:flutter_test/flutter_test.dart';\nimport '../lib/solution.dart';\n\nvoid main() {\n  testWidgets('Finds MyTextWidget instances', (WidgetTester tester) async {\n    await tester.pumpWidget(MyApp());\n    expect(find.byType(MyTextWidget), findsWidgets);\n    expect(find.byType(Column), findsOneWidget);\n  });\n}`,
    },
  ];

  for (const quest of quests) {
    const { error } = await supabase.from('quests').upsert({
      id: quest.id,
      slug: quest.slug,
      title: quest.title,
      module: quest.module,
      order_in_module: quest.order_in_module,
      description: quest.description,
      xp_bounty: quest.xp_bounty,
      starter_code: quest.starter_code,
      instructions_md: quest.instructions_md,
      test_code: quest.test_code,
      track: quest.track,
      level_id: null,
      kind: quest.track === 'A' ? 'dart_cli' : 'flutter_ui',
      difficulty: 'medium',
      xp: quest.xp_bounty,
      position: quest.order_in_module,
      content_hash: 'seed',
      published: true
    });
    if (error) {
      console.error('Error upserting quest', quest.slug, error);
    } else {
      console.log('Upserted quest:', quest.slug);
    }
  }
  
  console.log('Finished seeding.');
}

main().catch(console.error);
