/**
 * Live smoke test against the DartPad backend (opt-in: DARTPAD_LIVE=1).
 * Proves the composed programs (student code + harness + checks + stdin shim)
 * compile on the real compiler. Running them needs a browser: see e2e/runner.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { composeCheck, composeRun } from '../lib/code/compose';

const LIVE = process.env.DARTPAD_LIVE === '1';
const BASE =
  process.env.COMPILE_SERVICE_URL || 'https://stable.api.dartpad.dev';
const fx = (f: string) => readFileSync(join(__dirname, 'fixtures', f), 'utf8');

async function analyze(source: string) {
  const res = await fetch(`${BASE}/api/v3/analyze`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source }),
  });
  const json = (await res.json()) as {
    issues: { kind: string; message: string; location: { line: number } }[];
  };
  return json.issues.filter((i) => i.kind === 'error');
}

async function compile(source: string) {
  const res = await fetch(`${BASE}/api/v3/compileNewDDC`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source }),
  });
  return { status: res.status, body: await res.text() };
}

describe.skipIf(!LIVE)('DartPad backend (live)', () => {
  it('Dart checks compose and compile', async () => {
    const c = composeCheck({
      source: fx('delivery_trip.dart'),
      runtime: 'dart',
      checkCode: fx('delivery_trip.checks.dart'),
      nonce: 'live0001',
    });
    expect(await analyze(c.source)).toEqual([]);
    expect((await compile(c.source)).status).toBe(200);
  }, 60_000);

  it('Flutter checks compose and compile', async () => {
    const c = composeCheck({
      source: fx('tip_calculator.dart'),
      runtime: 'flutter',
      checkCode: fx('tip_calculator.checks.dart'),
      nonce: 'live0002',
    });
    expect(await analyze(c.source)).toEqual([]);
    expect((await compile(c.source)).status).toBe(200);
  }, 60_000);

  it('console input compiles, with or without dart:io', async () => {
    const program =
      "import 'dart:io';\nvoid main() { print('Age?'); int age = int.parse(stdin.readLineSync()!); print('Age: $age'); }";
    const out = composeRun(program, '19\n');
    const errors = await analyze(out);
    // DartPad flags the dart:io import itself; our stdin shadows dart:io's.
    expect(errors.every((e) => /dart:io/.test(e.message))).toBe(true);
    expect((await compile(out)).status).toBe(200);
  }, 60_000);

  it('a missing name from the task fails to compile past the student lines', async () => {
    const c = composeCheck({
      source: 'void main() {}',
      runtime: 'dart',
      checkCode: fx('delivery_trip.checks.dart'),
      nonce: 'live0003',
    });
    const errors = await analyze(c.source);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.every((e) => e.location.line > c.studentLines)).toBe(true);
  }, 60_000);
});
