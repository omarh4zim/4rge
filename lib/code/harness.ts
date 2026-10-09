/**
 * Dart sources the server appends to a student's program (lib/code/compose.ts).
 * They are compiled with the student's code by the DartPad backend and run in
 * the run frame, so every Check is a real execution (docs/01-architecture.md
 * §Checks). Kept free of `${` and backticks so they can live in TS strings.
 *
 * Check code (exercise_secrets.check_code) defines:
 *   void fourgeChecks(FourgeT t) { t.check('name', () async { ... }); }
 * and uses the FourgeT API below.
 */

/** Prefixed imports; prepended on line 1 so the student's line numbers don't move. */
export const HARNESS_IMPORTS =
  "import 'dart:async' as fasync; import 'dart:convert' as fconv; ";
export const FLUTTER_IMPORT = "import 'package:flutter/material.dart' as fm; ";

/** Lines the harness prints start with this, then the run's nonce and JSON. */
export const RESULT_MARKER = '\u0001FOURGE:';

export function harnessCore(nonce: string): string {
  return `
// ===== 4RGE check harness: added by the server, not part of your code =====
const String _fourgeNonce = '${nonce}';
final List<String> fourgeOutput = <String>[];
final List<String> fourgeErrors = <String>[];

void _fourgeEmit(Map<String, Object?> m) {
  fasync.Zone.root.print('\\u0001FOURGE:' + _fourgeNonce + ':' + fconv.jsonEncode(m));
}

class FourgeFail implements Exception {
  FourgeFail(this.message);
  final String message;
  @override
  String toString() => message;
}

String _fourgeShow(Object? v) {
  if (v is String) return '"' + v + '"';
  return '$v';
}

bool _fourgeEq(Object? a, Object? b) {
  if (a is num && b is num) return a == b;
  if (a is List && b is List) {
    if (a.length != b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (!_fourgeEq(a[i], b[i])) return false;
    }
    return true;
  }
  if (a is Set && b is Set) {
    return a.length == b.length && a.every((x) => b.any((y) => _fourgeEq(x, y)));
  }
  if (a is Map && b is Map) {
    if (a.length != b.length) return false;
    for (final k in a.keys) {
      if (!b.containsKey(k) || !_fourgeEq(a[k], b[k])) return false;
    }
    return true;
  }
  return a == b;
}

String _fourgeNorm(String s) => s
    .replaceAll('\\r\\n', '\\n')
    .split('\\n')
    .map((l) => l.trimRight())
    .join('\\n')
    .trim();

class _FourgeCase {
  _FourgeCase(this.name, this.body);
  final String name;
  final fasync.FutureOr<void> Function() body;
}

class FourgeT {
  FourgeT._();
  final List<_FourgeCase> _cases = <_FourgeCase>[];

  /** Everything the program printed so far. */
  String get output => fourgeOutput.join('\\n');
  List<String> get lines => List<String>.of(fourgeOutput);
  void clearOutput() => fourgeOutput.clear();

  void check(String name, fasync.FutureOr<void> Function() body) {
    _cases.add(_FourgeCase(name, body));
  }

  void fail(String message) => throw FourgeFail(message);

  void expectEq(Object? actual, Object? expected, [String? why]) {
    if (!_fourgeEq(actual, expected)) {
      throw FourgeFail(why ?? 'Expected ' + _fourgeShow(expected) + ' but got ' + _fourgeShow(actual) + '.');
    }
  }

  void expectTrue(bool value, [String? why]) {
    if (!value) throw FourgeFail(why ?? 'Expected this to be true.');
  }

  void expectFalse(bool value, [String? why]) {
    if (value) throw FourgeFail(why ?? 'Expected this to be false.');
  }

  void expectClose(num actual, num expected, [num tolerance = 0.000001, String? why]) {
    if ((actual - expected).abs() > tolerance) {
      throw FourgeFail(why ?? 'Expected about ' + _fourgeShow(expected) + ' but got ' + _fourgeShow(actual) + '.');
    }
  }

  void expectContains(String haystack, String needle, [String? why]) {
    if (!haystack.contains(needle)) {
      throw FourgeFail(why ?? 'Expected to find ' + _fourgeShow(needle) + '.');
    }
  }

  void expectThrows(void Function() body, [String? why]) {
    try {
      body();
    } catch (_) {
      return;
    }
    throw FourgeFail(why ?? 'Expected an error to be thrown, but nothing was thrown.');
  }

  /** The whole printed output, ignoring trailing spaces and line endings. */
  void expectOutput(String expected, [String? why]) {
    if (_fourgeNorm(output) != _fourgeNorm(expected)) {
      throw FourgeFail(why ?? 'The program printed:\\n' + _fourgeNorm(output) + '\\n\\nExpected:\\n' + _fourgeNorm(expected));
    }
  }

  void expectOutputContains(String text, [String? why]) {
    if (!output.contains(text)) {
      throw FourgeFail(why ?? 'Expected the program to print ' + _fourgeShow(text) + '.');
    }
  }

  void expectLine(String line, [String? why]) {
    if (!fourgeOutput.any((l) => l.trim() == line.trim())) {
      throw FourgeFail(why ?? 'Expected a printed line ' + _fourgeShow(line) + '.');
    }
  }
FLUTTER_API
}

Future<void> _fourgeRun(FourgeT t, Future<void> Function() boot) async {
  try {
    await boot();
  } catch (e) {
    fourgeErrors.add('$e');
  }
  try {
    fourgeChecks(t);
  } catch (e) {
    _fourgeEmit(<String, Object?>{'type': 'done', 'passed': 0, 'total': 0, 'errors': <String>['The checks could not start: $e']});
    return;
  }
  var passed = 0;
  for (final c in t._cases) {
    String? message;
    try {
      await fasync.Future<void>.sync(c.body).timeout(const Duration(seconds: 15));
    } on FourgeFail catch (e) {
      message = e.message;
    } on fasync.TimeoutException {
      message = 'This check took too long. Is there a loop that never ends?';
    } catch (e) {
      message = 'Your code threw an error: $e';
    }
    if (message == null) passed++;
    _fourgeEmit(<String, Object?>{'type': 'case', 'name': c.name, 'passed': message == null, 'message': message});
  }
  _fourgeEmit(<String, Object?>{'type': 'done', 'passed': passed, 'total': t._cases.length, 'errors': fourgeErrors.take(5).toList()});
}
`;
}

/** Extra FourgeT members for Flutter programs: read and drive the live widget tree. */
export const HARNESS_FLUTTER_API = `
  List<fm.Element> get _elements {
    final out = <fm.Element>[];
    void walk(fm.Element e) {
      out.add(e);
      e.visitChildren(walk);
    }
    final root = fm.WidgetsBinding.instance.rootElement;
    if (root != null) walk(root);
    return out;
  }

  /** Waits for Flutter to rebuild after a change. */
  Future<void> pump([int frames = 2]) async {
    for (var i = 0; i < frames; i++) {
      fm.WidgetsBinding.instance.scheduleFrame();
      await fm.WidgetsBinding.instance.endOfFrame;
    }
  }

  /** Every widget of type T on the screen, in tree order. */
  List<T> find<T>() => _elements.map((e) => e.widget).whereType<T>().toList();
  int count<T>() => find<T>().length;

  void expectWidget<T>([int atLeast = 1, String? why]) {
    final n = count<T>();
    if (n < atLeast) {
      throw FourgeFail(why ?? 'Expected ' + (atLeast == 1 ? 'a' : '$atLeast') + ' $T on the screen, found $n.');
    }
  }

  /** All text currently on the screen (Text and RichText). */
  List<String> get texts {
    final out = <String>[];
    for (final w in _elements.map((e) => e.widget)) {
      if (w is fm.Text) {
        out.add(w.data ?? w.textSpan?.toPlainText() ?? '');
      } else if (w is fm.RichText) {
        out.add(w.text.toPlainText());
      }
    }
    return out;
  }

  bool hasText(String text, {bool exact = false}) =>
      texts.any((s) => exact ? s.trim() == text.trim() : s.contains(text));

  void expectText(String text, {bool exact = false, String? why}) {
    if (!hasText(text, exact: exact)) {
      final seen = texts.where((s) => s.trim().isNotEmpty).take(12).map(_fourgeShow).join(', ');
      throw FourgeFail(why ?? 'Expected to see ' + _fourgeShow(text) + ' on the screen. It shows: ' + (seen.isEmpty ? 'no text' : seen) + '.');
    }
  }

  void expectNoText(String text, {String? why}) {
    if (hasText(text)) throw FourgeFail(why ?? 'Did not expect to see ' + _fourgeShow(text) + ' on the screen.');
  }

  List<fm.Element> get _fields =>
      _elements.where((e) => e.widget is fm.TextField).toList();

  /** Types into a text field: by position (0 = first) or by its hint/label text. */
  Future<void> enterText(Object field, String text) async {
    final fields = _fields;
    fm.Element? target;
    if (field is int) {
      if (field < fields.length) target = fields[field];
    } else {
      for (final f in fields) {
        final d = (f.widget as fm.TextField).decoration;
        if (d?.hintText == field || d?.labelText == field) target = f;
      }
    }
    if (target == null) {
      throw FourgeFail('Could not find the text field ' + _fourgeShow(field) + ' (found ' + fields.length.toString() + ' text fields).');
    }
    fm.EditableTextState? state;
    void walk(fm.Element e) {
      if (state != null) return;
      if (e is fm.StatefulElement && e.state is fm.EditableTextState) {
        state = e.state as fm.EditableTextState;
        return;
      }
      e.visitChildren(walk);
    }
    walk(target);
    if (state == null) throw FourgeFail('That text field is not ready yet.');
    state!.userUpdateTextEditingValue(
      fm.TextEditingValue(text: text, selection: fm.TextSelection.collapsed(offset: text.length)),
      fm.SelectionChangedCause.keyboard,
    );
    await pump();
  }

  void Function()? _tapHandler(fm.Widget w) {
    if (w is fm.ButtonStyleButton) return w.onPressed;
    if (w is fm.IconButton) return w.onPressed;
    if (w is fm.FloatingActionButton) return w.onPressed;
    if (w is fm.InkWell) return w.onTap;
    if (w is fm.GestureDetector) return w.onTap;
    if (w is fm.ListTile) return w.onTap;
    return null;
  }

  bool _isTappable(fm.Widget w) =>
      w is fm.ButtonStyleButton || w is fm.IconButton || w is fm.FloatingActionButton ||
      w is fm.InkWell || w is fm.GestureDetector || w is fm.ListTile;

  /** Presses the button (or tappable) whose text is [label]. */
  Future<void> tap(String label) async {
    fm.Element? hit;
    for (final e in _elements) {
      final w = e.widget;
      final s = w is fm.Text ? (w.data ?? w.textSpan?.toPlainText() ?? '') : null;
      if (s != null && s.trim().toLowerCase() == label.trim().toLowerCase()) {
        hit = e;
        break;
      }
    }
    if (hit == null) {
      throw FourgeFail('Could not find a button labelled ' + _fourgeShow(label) + '.');
    }
    fm.Widget? button;
    hit.visitAncestorElements((a) {
      if (_isTappable(a.widget)) {
        button = a.widget;
        return false;
      }
      return true;
    });
    if (button == null) throw FourgeFail(_fourgeShow(label) + ' is on the screen but is not a button.');
    final handler = _tapHandler(button!);
    if (handler == null) throw FourgeFail('The ' + _fourgeShow(label) + ' button is disabled (it has no onPressed).');
    handler();
    await pump();
  }

  /** Presses the [index]th widget of type T (e.g. a FloatingActionButton). */
  Future<void> tapType<T>([int index = 0]) async {
    final ws = find<T>();
    if (index >= ws.length) throw FourgeFail('Could not find a $T to press.');
    final handler = _tapHandler(ws[index] as fm.Widget);
    if (handler == null) throw FourgeFail('That $T is disabled.');
    handler();
    await pump();
  }
`;

/** Entry point for console (Dart-only) programs. */
export const HARNESS_MAIN_DART = `
void main() {
  final t = FourgeT._();
  fasync.runZonedGuarded(() {
    _fourgeRun(t, () async {
      final Object? r = Function.apply(__fourgeStudentMain, const <Object?>[]);
      if (r is fasync.Future) await r;
    });
  }, (e, s) {
    fourgeErrors.add('$e');
  }, zoneSpecification: fasync.ZoneSpecification(print: (self, parent, zone, line) {
    if (fourgeOutput.length < 2000) fourgeOutput.add(line);
    parent.print(zone, line);
  }));
}
`;

/** Entry point for Flutter programs: run the app, wait for frames, then check the tree. */
export const HARNESS_MAIN_FLUTTER = `
void main() {
  final t = FourgeT._();
  fasync.runZonedGuarded(() {
    fm.WidgetsFlutterBinding.ensureInitialized();
    final previous = fm.FlutterError.onError;
    fm.FlutterError.onError = (details) {
      fourgeErrors.add(details.exceptionAsString());
      previous?.call(details);
    };
    _fourgeRun(t, () async {
      final Object? r = Function.apply(__fourgeStudentMain, const <Object?>[]);
      if (r is fasync.Future) await r;
      await t.pump(3);
    });
  }, (e, s) {
    fourgeErrors.add('$e');
  }, zoneSpecification: fasync.ZoneSpecification(print: (self, parent, zone, line) {
    if (fourgeOutput.length < 2000) fourgeOutput.add(line);
    parent.print(zone, line);
  }));
}
`;

/** `stdin.readLineSync()` for the browser: answers from the Input box, echoed like a terminal. */
export function stdinShim(input: string): string {
  const lines = input.replace(/\r\n/g, '\n').split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  const literal = lines
    .map((l) => JSON.stringify(l).replace(/\$/g, '\\$'))
    .join(', ');
  return `
// ===== 4RGE console input: answers typed in the Input box =====
final stdin = _FourgeStdin(const <String>[${literal}]);
class _FourgeStdin {
  _FourgeStdin(this._lines);
  final List<String> _lines;
  int _next = 0;
  String? readLineSync({Object? encoding, bool retainNewlines = false}) {
    if (_next >= _lines.length) return null;
    final line = _lines[_next++];
    print(line);
    return retainNewlines ? line + '\\n' : line;
  }
}
`;
}
