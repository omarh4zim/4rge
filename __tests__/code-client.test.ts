import { describe, it, expect } from 'vitest';
import { translateError, ERROR_KEYS } from '../lib/code/errors';
import { readFrameMessage, frameSrc } from '../lib/code/frame-protocol';
import { isFlutterSource } from '../lib/code/mode';

describe('error translation table', () => {
  const cases: [string, string][] = [
    ["main.dart:4:13: Error: Method not found: 'main'.", 'no_main'],
    ["main.dart:26:26: Error: Expected ';' after this.", 'expected_semicolon'],
    ["Error: Undefined name 'counter'.", 'undefined_name'],
    [
      "The method 'setState' isn't defined for the type 'MyApp'.",
      'undefined_method',
    ],
    ["Error: Type 'Colum' not found.", 'undefined_class'],
    [
      "A value of type 'String' can't be assigned to a variable of type 'int'.",
      'type_mismatch',
    ],
    [
      "The argument type 'int' can't be assigned to the parameter type 'String'.",
      'type_mismatch',
    ],
    ['Null check operator used on a null value', 'null_check_runtime'],
    [
      "The body might complete normally, causing 'null' to be returned, but the return type, 'int', is a potentially non-nullable type.",
      'missing_return',
    ],
    ['Not a constant expression.', 'const_error'],
    [
      'RangeError (index): Index out of range: index should be less than 3: 5',
      'range_error',
    ],
    [
      'A RenderFlex overflowed by 42 pixels on the right.',
      'renderflex_overflow',
    ],
    ['Vertical viewport was given unbounded height.', 'unbounded_viewport'],
    [
      'setState() called after dispose(): _MyState#1234',
      'setstate_after_dispose',
    ],
  ];

  it.each(cases)('%s → %s', (message, key) => {
    expect(translateError(message)?.key).toBe(key);
  });

  it('fills in names from the message', () => {
    expect(translateError("Undefined name 'counter'.")?.meaning).toContain(
      "'counter'"
    );
    expect(
      translateError('A RenderFlex overflowed by 42 pixels')?.meaning
    ).toContain('42');
  });

  it('gives setState-specific advice', () => {
    expect(
      translateError(
        "The method 'setState' isn't defined for the type 'MyApp'."
      )?.tryThis
    ).toMatch(/StatefulWidget/);
  });

  it('returns null for messages it does not know', () => {
    expect(translateError('something completely different')).toBeNull();
  });

  it('every rule has a unique key', () => {
    expect(new Set(ERROR_KEYS).size).toBe(ERROR_KEYS.length);
  });
});

describe('parent side of the frame protocol', () => {
  const frameWin = {} as Window;
  const msg = (data: unknown, source: unknown = frameWin, origin = 'null') =>
    ({ data, source, origin }) as Pick<
      MessageEvent,
      'source' | 'origin' | 'data'
    >;

  it('accepts typed messages from our own opaque-origin frame', () => {
    expect(
      readFrameMessage(msg({ sender: 'frame', type: 'ready' }), frameWin)
    ).toEqual({ sender: 'frame', type: 'ready' });
    expect(
      readFrameMessage(
        msg({ sender: 'frame', type: 'stdout', message: 42 }),
        frameWin
      )
    ).toEqual({
      sender: 'frame',
      type: 'stdout',
      message: '42',
    });
  });

  it('ignores other windows, real origins, and unknown shapes', () => {
    expect(
      readFrameMessage(msg({ sender: 'frame', type: 'ready' }, {}), frameWin)
    ).toBeNull();
    expect(
      readFrameMessage(
        msg(
          { sender: 'frame', type: 'ready' },
          frameWin,
          'https://evil.example'
        ),
        frameWin
      )
    ).toBeNull();
    expect(
      readFrameMessage(msg({ sender: 'other', type: 'ready' }), frameWin)
    ).toBeNull();
    expect(
      readFrameMessage(msg({ sender: 'frame', type: 'execute' }), frameWin)
    ).toBeNull();
    expect(readFrameMessage(msg(null), frameWin)).toBeNull();
    expect(
      readFrameMessage(msg({ sender: 'frame', type: 'ready' }), null)
    ).toBeNull();
  });

  it('builds the frame URL with the app origin encoded', () => {
    expect(frameSrc('https://run.4rge.dev/', 'https://app.4rge.dev')).toBe(
      'https://run.4rge.dev/frame.html?parent=https%3A%2F%2Fapp.4rge.dev'
    );
  });
});

describe('Flutter vs Dart-only mode', () => {
  it('detects a Flutter import', () => {
    expect(
      isFlutterSource("import 'package:flutter/material.dart';\nvoid main() {}")
    ).toBe(true);
    expect(isFlutterSource('  import "package:flutter/widgets.dart";')).toBe(
      true
    );
  });
  it('treats everything else as a console program', () => {
    expect(isFlutterSource("void main() { print('hi'); }")).toBe(false);
    expect(
      isFlutterSource(
        "// import 'package:flutter/material.dart';\nvoid main() {}"
      )
    ).toBe(false);
    expect(isFlutterSource("import 'dart:math';\nvoid main() {}")).toBe(false);
  });
});
