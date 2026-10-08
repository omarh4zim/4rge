import { NextResponse } from 'next/server';
import { z } from 'zod';
import { consumeRateLimit, type LimitKind } from '@/lib/auth/rate-limit';
import { createClient } from '@/lib/supabase/server';
import { composeRun } from './compose';
import {
  callCompileService,
  type ServiceEndpoint,
  type ServiceResult,
} from './compile-client';

/**
 * Shared logic for /api/code/* (docs/01-architecture.md §Runner): onboarded
 * session, body validation, 100 KB cap and per-user rate limits, then a proxy
 * call to the DartPad backend. The limits also keep us a polite client of
 * Google's public instance.
 */

export type CodeKind =
  'analyze' | 'format' | 'complete' | 'document' | 'compile' | 'reload';

export const MAX_SOURCE_BYTES = 100 * 1024;
const MAX_DELTA_DILL_BYTES = 1024 * 1024;

const ENDPOINT: Record<CodeKind, ServiceEndpoint> = {
  analyze: 'analyze',
  format: 'format',
  complete: 'complete',
  document: 'document',
  compile: 'compileNewDDC',
  reload: 'compileNewDDCReload',
};

const source = z.string();
const offset = z.number().int().min(0);
const SCHEMAS = {
  analyze: z.object({ source }),
  format: z.object({ source, offset: offset.optional() }),
  complete: z.object({ source, offset }),
  document: z.object({ source, offset }),
  // stdin: lines for stdin.readLineSync() (the Input box); compiled in as a shim.
  compile: z.object({ source, stdin: z.string().max(10_000).nullish() }),
  reload: z.object({
    source,
    deltaDill: z.string().max(MAX_DELTA_DILL_BYTES),
    stdin: z.string().max(10_000).nullish(),
  }),
} satisfies Record<CodeKind, z.ZodType>;

export type CodeDeps = {
  userId(): Promise<string | null>;
  rateLimit(kind: LimitKind, subject: string): Promise<boolean>;
  callService(
    endpoint: ServiceEndpoint,
    body: Record<string, unknown>
  ): Promise<ServiceResult>;
};

export async function onboardedUserId(): Promise<string | null> {
  // A session alone isn't enough: like every app feature, compiling needs a
  // finished onboarding (doc 11 gates). Others are treated as signed out.
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at')
    .eq('id', data.user.id)
    .maybeSingle();
  return profile?.onboarded_at ? data.user.id : null;
}

export const defaultDeps: CodeDeps = {
  userId: onboardedUserId,
  rateLimit: consumeRateLimit,
  callService: callCompileService,
};

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function handleCode(
  kind: CodeKind,
  req: Request,
  deps: CodeDeps = defaultDeps
) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json({ error: 'bad_request', message: 'Body must be JSON' }, 400);
  }
  const parsed = SCHEMAS[kind].safeParse(raw);
  if (!parsed.success)
    return json({ error: 'bad_request', message: 'Invalid request' }, 400);
  const body = parsed.data as Record<string, unknown>;

  const userId = await deps.userId();
  if (!userId)
    return json({ error: 'unauthorized', message: 'Sign in to run code' }, 401);
  const code = body.source as string;
  if (Buffer.byteLength(code, 'utf8') > MAX_SOURCE_BYTES)
    return json(
      { error: 'too_large', message: 'Code is over the 100 KB limit' },
      413
    );
  // Compile and reload also share one "build" budget: a reload recompiles the
  // whole library, so it costs about as much as a full compile.
  const isBuild = kind === 'compile' || kind === 'reload';
  if (
    !(await deps.rateLimit(kind, `user:${userId}`)) ||
    (isBuild && !(await deps.rateLimit('build', `user:${userId}`)))
  )
    return json(
      {
        error: 'rate_limited',
        message: 'Too many requests. Wait a minute and try again.',
      },
      429
    );

  const { stdin, ...rest } = body;
  const out = await deps.callService(ENDPOINT[kind], {
    ...rest,
    source: isBuild ? composeRun(code, stdin as string | null) : code,
  });
  if (!out.ok) return serviceError(out);
  if (isBuild) {
    const data = out.data as { result: string; deltaDill?: string | null };
    return json({ result: data.result, deltaDill: data.deltaDill ?? null });
  }
  return json(out.data);
}

export function serviceError(out: Extract<ServiceResult, { ok: false }>) {
  return out.kind === 'compile'
    ? json({ error: 'compile', message: out.message }, 400)
    : json(
        {
          error: 'unavailable',
          message:
            'The compiler is unavailable right now. Try again in a moment.',
        },
        503
      );
}
