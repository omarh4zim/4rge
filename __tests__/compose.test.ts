import { describe, it, expect } from 'vitest';
import {
  composeCheck,
  composeRun,
  prependOnFirstLine,
  renameStudentMain,
} from '../lib/code/compose';

describe('renameStudentMain', () => {
  it('renames the top-level main in its common forms', () => {
    for (const src of [
      'void main() {}',
      'main() {}',
      'Future<void> main() async {}',
      'void main () => runApp(App());',
    ]) {
      const r = renameStudentMain(src);
      expect(r.found).toBe(true);
      expect(r.source).toContain('__fourgeStudentMain');
      expect(r.source).not.toMatch(/\bmain\s*\(/);
    }
  });

  it('prefers a column-0 main over an indented method named main', () => {
    const src = 'class A {\n  void main() {}\n}\nvoid main() {}';
    const r = renameStudentMain(src);
    expect(r.source).toBe(
      'class A {\n  void main() {}\n}\nvoid __fourgeStudentMain() {}'
    );
  });

  it('reports a program without main', () => {
    expect(renameStudentMain('int add(int a, int b) => a + b;').found).toBe(
      false
    );
  });
});

describe('prependOnFirstLine', () => {
  it('keeps line numbers', () => {
    const out = prependOnFirstLine(
      "import 'x';\nvoid main() {}",
      'import "a"; '
    );
    expect(out.split('\n')).toHaveLength(2);
    expect(out.startsWith('import "a"; import')).toBe(true);
  });
  it('keeps a library directive first', () => {
    expect(
      prependOnFirstLine('library foo;\nvoid main() {}', 'import "a"; ')
    ).toBe('library foo; import "a"; \nvoid main() {}');
  });
});

describe('composeCheck', () => {
  const base = {
    source:
      "import 'package:flutter/material.dart';\nvoid main() => runApp(const Text('x'));",
    checkCode: 'void fourgeChecks(FourgeT t) {}',
    nonce: 'abc12345',
  };

  it('keeps the student code on lines 1..n and appends the harness', () => {
    const c = composeCheck({ ...base, runtime: 'flutter' });
    const lines = c.source.split('\n');
    expect(c.studentLines).toBe(2);
    expect(lines[0]).toContain("import 'package:flutter/material.dart' as fm;");
    expect(lines[0]).toContain("import 'package:flutter/material.dart';");
    expect(lines[1]).toBe(
      "void __fourgeStudentMain() => runApp(const Text('x'));"
    );
    expect(c.source).toContain("const String _fourgeNonce = 'abc12345';");
    expect(c.source).toContain('Future<void> pump(');
    expect(c.source).toContain('void fourgeChecks(FourgeT t) {}');
  });

  it('Dart programs get no Flutter API', () => {
    const c = composeCheck({
      ...base,
      source: 'void main() { print(1); }',
      runtime: 'dart',
    });
    expect(c.source).not.toContain('package:flutter');
    expect(c.source).not.toContain('enterText');
  });

  it('adds a stub when there is no main', () => {
    const c = composeCheck({
      ...base,
      source: 'int add(int a, int b) => a + b;',
      runtime: 'dart',
    });
    expect(c.hasMain).toBe(false);
    expect(c.source).toContain('void __fourgeStudentMain() {}');
  });

  it('rejects a nonce that could break out of the string', () => {
    expect(() =>
      composeCheck({ ...base, runtime: 'dart', nonce: "x'; evil" })
    ).toThrow();
  });
});

describe('composeRun + stdin', () => {
  it('leaves code alone without input', () => {
    expect(composeRun('void main() {}')).toBe('void main() {}');
  });
  it('escapes input lines as Dart strings', () => {
    const out = composeRun('void main() {}', 'Ali\n$x "q"\n');
    expect(out).toContain('const <String>["Ali", "\\$x \\"q\\""]');
    expect(out).toContain('String? readLineSync(');
  });
});
