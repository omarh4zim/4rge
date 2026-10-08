import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { consumeRateLimit, type LimitKind } from '@/lib/auth/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { callCompileService, type ServiceResult } from './compile-client';
import { composeCheck, type Runtime } from './compose';
import {
  json,
  MAX_SOURCE_BYTES,
  onboardedUserId,
  serviceError,
} from './handler';

/**
 * POST /api/code/check (docs/01-architecture.md §Checks): the student's code
 * + the exercise's hidden checks, compiled by the DartPad backend. The browser
 * gets compiled JS and a nonce; the check source never leaves the server.
 */

const CHECKED_KINDS = new Set(['fix', 'fill', 'write', 'build']);

const schema = z.object({
  exerciseId: z.uuid(),
  source: z.string(),
});

export type CheckExercise = {
  id: string;
  kind: string;
  runtime: Runtime;
  stdin: string;
};

export type CheckDeps = {
  userId(): Promise<string | null>;
  rateLimit(kind: LimitKind, subject: string): Promise<boolean>;
  /** With the user's own client, so RLS decides whether they can see it. */
  loadExercise(id: string): Promise<CheckExercise | null>;
  /** Service role: the hidden check code. */
  loadCheckCode(id: string): Promise<string | null>;
  compile(source: string): Promise<ServiceResult>;
  nonce(): string;
};

export const defaultCheckDeps: CheckDeps = {
  userId: onboardedUserId,
  rateLimit: consumeRateLimit,
  async loadExercise(id) {
    const supabase = await createClient();
    const { data } = await supabase
      .from('exercises')
      .select('id, kind, runtime, stdin')
      .eq('id', id)
      .maybeSingle();
    return data as CheckExercise | null;
  },
  async loadCheckCode(id) {
    const { data } = await createAdminClient()
      .from('exercise_secrets')
      .select('check_code')
      .eq('exercise_id', id)
      .maybeSingle();
    return data?.check_code?.trim() ? data.check_code : null;
  },
  compile: (source) => callCompileService('compileNewDDC', { source }),
  nonce: () => randomBytes(9).toString('hex'),
};

/**
 * Compiler errors located after the student's own lines come from the checks
 * referring to something the task asked for (a class, function or field).
 */
export function explainCheckCompileError(
  message: string,
  studentLines: number
): { message: string; inChecks: boolean } {
  const located = [...message.matchAll(/main\.dart:(\d+):\d+/g)].map((m) =>
    Number(m[1])
  );
  if (located.length === 0 || located.some((l) => l <= studentLines))
    return { message, inChecks: false };
  const names = [
    ...new Set(
      [...message.matchAll(/'([A-Za-z_$][A-Za-z0-9_$]*)'/g)].map((m) => m[1])
    ),
  ].filter((n) => !n.startsWith('fourge') && !n.startsWith('_fourge'));
  return {
    inChecks: true,
    message:
      names.length > 0
        ? `Your code compiles, but the task also needs: ${names.join(', ')}. Check the names and parameters in the task.`
        : "Your code compiles, but it doesn't match what the task asks for yet (a name or a parameter is different). Re-read the task.",
  };
}

export async function handleCheck(
  req: Request,
  deps: CheckDeps = defaultCheckDeps
) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json({ error: 'bad_request', message: 'Body must be JSON' }, 400);
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success)
    return json({ error: 'bad_request', message: 'Invalid request' }, 400);
  const { exerciseId, source } = parsed.data;

  const userId = await deps.userId();
  if (!userId)
    return json({ error: 'unauthorized', message: 'Sign in to run code' }, 401);
  if (Buffer.byteLength(source, 'utf8') > MAX_SOURCE_BYTES)
    return json(
      { error: 'too_large', message: 'Code is over the 100 KB limit' },
      413
    );
  if (
    !(await deps.rateLimit('check', `user:${userId}`)) ||
    !(await deps.rateLimit('build', `user:${userId}`))
  )
    return json(
      {
        error: 'rate_limited',
        message: 'Too many checks. Wait a minute and try again.',
      },
      429
    );

  const exercise = await deps.loadExercise(exerciseId);
  if (!exercise)
    return json({ error: 'not_found', message: 'Exercise not found' }, 404);
  if (!CHECKED_KINDS.has(exercise.kind))
    return json(
      { error: 'bad_request', message: 'This exercise is not checked by code' },
      400
    );
  const checkCode = await deps.loadCheckCode(exerciseId);
  if (!checkCode)
    return json(
      {
        error: 'no_checks',
        message: "This exercise doesn't have checks yet. Ask your teacher.",
      },
      409
    );

  const nonce = deps.nonce();
  const composed = composeCheck({
    source,
    runtime: exercise.runtime,
    checkCode,
    nonce,
    stdin: exercise.stdin || null,
  });
  const out = await deps.compile(composed.source);
  if (!out.ok) {
    if (out.kind !== 'compile') return serviceError(out);
    const explained = explainCheckCompileError(
      out.message,
      composed.studentLines
    );
    return json({ error: 'compile', ...explained }, 400);
  }
  const data = out.data as { result: string };
  return json({
    result: data.result,
    nonce,
    isFlutter: exercise.runtime === 'flutter',
    studentLines: composed.studentLines,
  });
}
