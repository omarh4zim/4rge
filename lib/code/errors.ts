/**
 * Error-translation table (doc 13 §3: "What this means / What to try").
 * R4 seeds it with the common compiler and runtime errors for the sandbox
 * console; R5.3 extends it with `error_key` for grading (REBUILD-PLAN).
 *
 * This only explains a message the real compiler/runtime already produced.
 * It never decides whether code is right (non-negotiable 1).
 */

export type Translation = {
  key: string;
  meaning: string;
  tryThis: string;
};

type Rule = {
  key: string;
  pattern: RegExp;
  meaning: (m: RegExpMatchArray) => string;
  tryThis: (m: RegExpMatchArray) => string;
};

const RULES: Rule[] = [
  {
    key: 'no_main',
    pattern: /Method not found: 'main'|No 'main' method/,
    meaning: () =>
      "This file has no main() function, so there's nothing to start.",
    tryThis: () =>
      'Add one that calls your code, e.g. void main() { print(yourFunction()); }. Quests that only define a function are checked by their tests when you submit.',
  },
  {
    key: 'expected_semicolon',
    pattern: /Expected ';' after this|Expected to find ';'/,
    meaning: () => 'A statement is missing its semicolon at the end.',
    tryThis: () => 'Add a ; at the end of the line the error points to.',
  },
  {
    key: 'unbalanced_brackets',
    pattern: /Expected to find '([)\]}])'|Can't find '([)\]}])' to match/,
    meaning: (m) =>
      `A bracket was opened but never closed: Dart was looking for '${m[1] ?? m[2]}'.`,
    tryThis: () =>
      'Check that every (, [ and { has a matching closing bracket. Format the code (Shift+Alt+F) to see the nesting.',
  },
  {
    key: 'undefined_name',
    pattern: /Undefined name '([^']+)'|The getter '([^']+)' isn't defined/,
    meaning: (m) => `Dart doesn't know anything called '${m[1] ?? m[2]}' here.`,
    tryThis: () =>
      'Check the spelling and capital letters, and that the variable is declared before you use it and is in scope.',
  },
  {
    key: 'undefined_method',
    pattern:
      /The method '([^']+)' isn't defined for the (?:type|class) '([^']+)'/,
    meaning: (m) => `'${m[2]}' has no method called '${m[1]}'.`,
    tryThis: (m) =>
      m[1] === 'setState'
        ? 'setState only exists inside a State class. Make the widget a StatefulWidget and call setState from its State.'
        : 'Check the spelling, or hover the object to see what methods it has.',
  },
  {
    key: 'undefined_class',
    pattern: /(?:Type|Class) '([^']+)' not found|Undefined class '([^']+)'/,
    meaning: (m) => `There is no type called '${m[1] ?? m[2]}' in this file.`,
    tryThis: () =>
      "Check the spelling, and import the library it comes from (for widgets: import 'package:flutter/material.dart').",
  },
  {
    key: 'type_mismatch',
    pattern:
      /A value of type '([^']+)' can't be (?:assigned to a variable of|returned from a function with return) type '([^']+)'|The argument type '([^']+)' can't be assigned to the parameter type '([^']+)'/,
    meaning: (m) =>
      `You gave a ${m[1] ?? m[3]} where Dart expects a ${m[2] ?? m[4]}.`,
    tryThis: () =>
      'Convert the value (e.g. .toString(), int.parse(...)) or change the declared type so they match.',
  },
  {
    key: 'null_safety',
    pattern:
      /can't be (?:assigned|returned|used).*because it's potentially null|The property '[^']+' can't be unconditionally accessed because the receiver can be 'null'/,
    meaning: () =>
      'This value might be null, and Dart won’t let you use it as if it never is.',
    tryThis: () =>
      'Check for null first (if (x != null) …), give a default with ??, or use ?. to access it safely.',
  },
  {
    key: 'null_check_runtime',
    pattern: /Null check operator used on a null value|Unexpected null value/,
    meaning: () =>
      'The app used ! on something that was actually null while it was running.',
    tryThis: () =>
      'Find the ! on that line and make sure the value is set before it runs, or handle the null case.',
  },
  {
    key: 'missing_return',
    pattern: /The body might complete normally, causing 'null' to be returned/,
    meaning: () =>
      'This function promises to return a value, but some path through it ends without a return.',
    tryThis: () =>
      'Add a return statement at the end (or in every if/else branch).',
  },
  {
    key: 'const_error',
    pattern:
      /Not a constant expression|Invalid constant value|Cannot invoke a non-'const' constructor where a const expression is expected/,
    meaning: () =>
      "Something marked const uses a value that isn't known until the app runs.",
    tryThis: () => 'Remove the const keyword in front of that widget or value.',
  },
  {
    key: 'range_error',
    pattern:
      /RangeError \(index\)|RangeError: Index out of range|Invalid value: Not in inclusive range/,
    meaning: () => "The code asked for a list position that doesn't exist.",
    tryThis: () =>
      'Lists start at 0 and end at length - 1. Check the index and the list length.',
  },
  {
    key: 'renderflex_overflow',
    pattern: /A RenderFlex overflowed by ([\d.]+) pixels/,
    meaning: (m) => `A Row or Column is ${m[1]} pixels too big for the screen.`,
    tryThis: () =>
      'Wrap the long child in Expanded or Flexible, or make the area scrollable (SingleChildScrollView / ListView).',
  },
  {
    key: 'unbounded_viewport',
    pattern:
      /Vertical viewport was given unbounded height|RenderBox was not laid out/,
    meaning: () =>
      'A scrolling list was put inside something that lets it grow forever.',
    tryThis: () =>
      'Wrap the ListView in Expanded (inside a Column) or give it a fixed height with SizedBox.',
  },
  {
    key: 'setstate_after_dispose',
    pattern: /setState\(\) called after dispose\(\)/,
    meaning: () => 'The code updated a screen that had already been closed.',
    tryThis: () =>
      'Check `if (mounted)` before calling setState after an await or a timer.',
  },
];

/** The first matching explanation for a compiler/runtime message, or null. */
export function translateError(message: string): Translation | null {
  for (const rule of RULES) {
    const m = message.match(rule.pattern);
    if (m)
      return {
        key: rule.key,
        meaning: rule.meaning(m),
        tryThis: rule.tryThis(m),
      };
  }
  return null;
}

export const ERROR_KEYS = RULES.map((r) => r.key);
