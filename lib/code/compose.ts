/**
 * Builds the one Dart file the DartPad backend compiles (docs/01-architecture.md
 * §Checks). Composition only: whether code passes is decided by running it.
 *
 *  line 1      harness imports (prefixed) + the student's line 1
 *  lines 2..n  the student's code, unchanged (so error line numbers match)
 *  after       harness, the exercise's hidden checks, the stdin shim
 */
import {
  FLUTTER_IMPORT,
  HARNESS_FLUTTER_API,
  HARNESS_IMPORTS,
  HARNESS_MAIN_DART,
  HARNESS_MAIN_FLUTTER,
  harnessCore,
  stdinShim,
} from './harness';

export type Runtime = 'dart' | 'flutter';

/** Top-level `main(` declarations: column 0 first, else any indentation. */
const MAIN_AT_COLUMN_0 =
  /^((?:(?:void|dynamic|Future<void>|Future)\s+)?)main(\s*\()/m;
const MAIN_INDENTED =
  /^([ \t]*(?:(?:void|dynamic|Future<void>|Future)\s+)?)main(\s*\()/m;

/** Renames the student's top-level main so the harness can own `main()`. */
export function renameStudentMain(source: string): {
  source: string;
  found: boolean;
} {
  for (const re of [MAIN_AT_COLUMN_0, MAIN_INDENTED]) {
    if (re.test(source))
      return {
        source: source.replace(re, '$1__fourgeStudentMain$2'),
        found: true,
      };
  }
  return { source, found: false };
}

/**
 * Puts `imports` on line 1 without adding a line. A leading `library`
 * directive must stay first, so the imports go right after it on its line.
 */
export function prependOnFirstLine(source: string, imports: string): string {
  const lib = /^(\s*library\b[^;]*;)/.exec(source);
  if (lib) return lib[1] + ' ' + imports + source.slice(lib[1].length);
  return imports + source;
}

export function lineCount(source: string): number {
  return source.split('\n').length;
}

/** A plain run: the student's code plus console input when given. */
export function composeRun(source: string, stdin?: string | null): string {
  if (stdin == null) return source;
  return source + '\n' + stdinShim(stdin);
}

export type ComposedCheck = {
  source: string;
  /** Lines 1..studentLines are the student's own code. */
  studentLines: number;
  hasMain: boolean;
};

/** The student's program + harness + hidden checks, as one library. */
export function composeCheck(opts: {
  source: string;
  runtime: Runtime;
  checkCode: string;
  nonce: string;
  stdin?: string | null;
}): ComposedCheck {
  const { source, runtime, checkCode, nonce } = opts;
  if (!/^[A-Za-z0-9]{6,32}$/.test(nonce)) throw new Error('bad nonce');
  const studentLines = lineCount(source);
  const renamed = renameStudentMain(source);
  const imports =
    HARNESS_IMPORTS + (runtime === 'flutter' ? FLUTTER_IMPORT : '');
  const parts = [
    prependOnFirstLine(renamed.source, imports),
    renamed.found ? '' : '\nvoid __fourgeStudentMain() {}\n',
    harnessCore(nonce).replace(
      'FLUTTER_API',
      runtime === 'flutter' ? HARNESS_FLUTTER_API : ''
    ),
    runtime === 'flutter' ? HARNESS_MAIN_FLUTTER : HARNESS_MAIN_DART,
    '\n// ===== Checks for this exercise =====\n' + checkCode + '\n',
  ];
  if (opts.stdin != null) parts.push(stdinShim(opts.stdin));
  return {
    source: parts.join('\n'),
    studentLines,
    hasMain: renamed.found,
  };
}
