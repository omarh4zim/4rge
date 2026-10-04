/**
 * Flutter app vs Dart console program (doc 13 §3 "Dart-only mode"). This picks
 * which runtime libraries the frame loads and whether the phone is shown; the
 * compiler still decides whether the code is valid.
 */
export function isFlutterSource(code: string): boolean {
  return /^\s*import\s+['"]package:flutter\//m.test(code);
}
