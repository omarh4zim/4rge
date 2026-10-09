import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeOutput, parseResultLine } from '@/lib/code/check-result';
import { composeCheck, composeRun } from '@/lib/code/compose';
import { LecturePackSchema, type LecturePack } from '@/lib/teach/pack';

/**
 * Lecture packs (lib/teach/pack.ts). Always validates the committed demo
 * pack; PACKS_DIR=<dir> validates built packs there too (e.g. the git-ignored
 * assets/pack). DART_VM=1 also runs every console example and exercise on the
 * local Dart VM: solutions must pass their checks, starters must not, predict
 * answers must match the real output. The browser run (e2e/pack.spec.ts)
 * stays the final word; the VM prints whole doubles as "25.0" where the
 * browser prints "25", so outputs are compared with that difference removed.
 */

const dirs = ['e2e/fixtures/packs', process.env.PACKS_DIR].filter(
  (d): d is string => !!d && fs.existsSync(d)
);
const packs = dirs.flatMap((d) =>
  fs
    .readdirSync(d)
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({
      file: path.join(d, f),
      raw: JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')) as unknown,
    }))
);

const vm = process.env.DART_VM === '1';
const tmp = vm ? fs.mkdtempSync(path.join(os.tmpdir(), 'packs-')) : '';

/** What the browser would print: whole-number doubles lose their ".0". */
const asWeb = (s: string) => s.replace(/\b(\d+)\.0\b/g, '$1');

function runDart(source: string, name: string): { out: string; ok: boolean } {
  const file = path.join(tmp, `${name.replace(/[^\w-]+/g, '_')}.dart`);
  fs.writeFileSync(file, source);
  try {
    const out = execFileSync('dart', ['run', file], {
      encoding: 'utf8',
      timeout: 60_000,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { out, ok: true };
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string };
    return { out: `${err.stdout ?? ''}\n${err.stderr ?? ''}`, ok: false };
  }
}

function checkResult(
  source: string,
  checkCode: string,
  stdin: string,
  name: string
) {
  const nonce = 'vmcheck01';
  const composed = composeCheck({
    source,
    runtime: 'dart',
    checkCode,
    nonce,
    stdin: stdin || null,
  });
  const { out, ok } = runDart(composed.source, name);
  let done: { passed: number; total: number; errors: string[] } | null = null;
  const failed: string[] = [];
  for (const line of out.split('\n')) {
    const r = parseResultLine(line.trimEnd(), nonce);
    if (r?.type === 'done') done = r;
    if (r?.type === 'case' && !r.case.passed)
      failed.push(`${r.case.name}: ${r.case.message}`);
  }
  return { ok, out, done, failed };
}

describe.each(packs)('lecture pack $file', ({ file, raw }) => {
  const parsed = LecturePackSchema.safeParse(raw);

  it('matches the pack format', () => {
    expect(parsed.error?.issues.slice(0, 5) ?? []).toEqual([]);
  });
  if (!parsed.success) return;
  const pack: LecturePack = parsed.data;

  it('slide references point at real slides', () => {
    const last = pack.slides.at(-1)?.number ?? 0;
    for (const t of pack.topics) {
      const refs = [
        ...t.draft.sections.flatMap((s) => s.slides),
        ...t.draft.examples.flatMap((e) => e.slides),
      ];
      if (last)
        for (const n of refs) expect(n, `${t.title}`).toBeLessThanOrEqual(last);
    }
  });

  it('every check-based exercise has check code and exactly 3 hints', () => {
    for (const t of pack.topics)
      for (const x of t.draft.exercises) {
        if (['fix', 'fill', 'write', 'build'].includes(x.kind))
          expect(x.check_code, x.title).toContain(
            'void fourgeChecks(FourgeT t)'
          );
        if (x.kind !== 'explain') expect(x.hints, x.title).toHaveLength(3);
      }
  });

  const consoleExercises = pack.topics.flatMap((t) =>
    t.draft.exercises
      .filter((x) => x.runtime === 'dart')
      .map((x) => ({ topic: t.title, x }))
  );
  const consoleExamples = pack.topics.flatMap((t) =>
    t.draft.examples
      .filter((e) => e.runtime === 'dart')
      .map((e) => ({ topic: t.title, e }))
  );

  it.runIf(vm).each(consoleExercises)(
    'exercise "$x.title" ($x.kind)',
    ({ x }) => {
      if (x.kind === 'explain') return;
      if (x.kind === 'predict') {
        const { out, ok } = runDart(
          composeRun(x.starter_code, x.stdin || null),
          x.title
        );
        expect(ok, out).toBe(true);
        expect(normalizeOutput(asWeb(out))).toBe(normalizeOutput(x.solution));
        return;
      }
      const sol = checkResult(
        x.solution,
        x.check_code,
        x.stdin,
        `${x.title}-solution`
      );
      expect(sol.failed, sol.out.slice(-1500)).toEqual([]);
      expect(sol.done, sol.out.slice(-1500)).not.toBeNull();
      expect(sol.done!.total).toBeGreaterThan(0);
      expect(sol.done!.passed).toBe(sol.done!.total);
      // The starter must not already pass (it may not even compile).
      if (x.starter_code.trim()) {
        const start = checkResult(
          x.starter_code,
          x.check_code,
          x.stdin,
          `${x.title}-starter`
        );
        const passedAll =
          start.done !== null &&
          start.done.total > 0 &&
          start.done.passed === start.done.total;
        expect(passedAll, 'the starter code already passes every check').toBe(
          false
        );
      }
    },
    120_000
  );

  it.runIf(vm).each(consoleExamples)(
    'example "$e.title" runs and its predict answer is right',
    ({ e }) => {
      const { out, ok } = runDart(composeRun(e.code, e.stdin || null), e.title);
      expect(ok, out.slice(-1500)).toBe(true);
      if (e.predict) {
        const right = e.predict.choices[e.predict.answer];
        expect(normalizeOutput(right)).toBe(normalizeOutput(asWeb(out)));
      }
    },
    120_000
  );
});
