import { RESULT_MARKER } from './harness';

/** One check from the harness (lib/code/harness.ts). */
export type CheckCase = {
  name: string;
  passed: boolean;
  message: string | null;
};

export type CheckOutcome =
  | {
      kind: 'done';
      passed: number;
      total: number;
      cases: CheckCase[];
      /** Uncaught errors from the program itself (first 5). */
      errors: string[];
    }
  | { kind: 'compile'; message: string; inChecks: boolean }
  | { kind: 'error'; message: string }
  | { kind: 'timeout' }
  | { kind: 'cancelled' };

export type ResultLine =
  | { type: 'case'; case: CheckCase }
  | { type: 'done'; passed: number; total: number; errors: string[] };

/**
 * Reads one printed line. Only lines carrying this run's nonce count, so a
 * program can't report results for a different Check run.
 */
export function parseResultLine(
  line: string,
  nonce: string
): ResultLine | null {
  const prefix = `${RESULT_MARKER}${nonce}:`;
  if (!line.startsWith(prefix)) return null;
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(line.slice(prefix.length)) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (data.type === 'case') {
    return {
      type: 'case',
      case: {
        name: String(data.name ?? '').slice(0, 300),
        passed: data.passed === true,
        message:
          typeof data.message === 'string' ? data.message.slice(0, 1500) : null,
      },
    };
  }
  if (data.type === 'done') {
    return {
      type: 'done',
      passed: Number(data.passed) || 0,
      total: Number(data.total) || 0,
      errors: Array.isArray(data.errors)
        ? data.errors.map((e) => String(e).slice(0, 500)).slice(0, 5)
        : [],
    };
  }
  return null;
}

/** All checks ran and passed (a program with zero checks never passes). */
export function checkPassed(o: CheckOutcome): boolean {
  return o.kind === 'done' && o.total > 0 && o.passed === o.total;
}

/** Normalizes printed output for Predict comparisons. */
export function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .trim();
}

/** A one-line summary for attempts.summary and the tutor. */
export function summarizeOutcome(o: CheckOutcome): string {
  switch (o.kind) {
    case 'done': {
      const failed = o.cases.find((c) => !c.passed);
      if (!failed && o.total > 0) return `All ${o.total} checks passed.`;
      if (!failed) return o.errors[0] ?? 'No checks ran.';
      return `Failed "${failed.name}": ${failed.message ?? ''}`.slice(0, 2000);
    }
    case 'compile':
      return `Compile error: ${o.message}`.slice(0, 2000);
    case 'error':
      return o.message.slice(0, 2000);
    case 'timeout':
      return 'The checks timed out.';
    case 'cancelled':
      return 'Cancelled.';
  }
}
