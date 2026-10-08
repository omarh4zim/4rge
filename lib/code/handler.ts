import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { consumeRateLimit, type LimitKind } from '@/lib/auth/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import {
  callCompileService,
  type ServiceEndpoint,
  type ServiceResult,
} from './compile-client';
import { COMPILER_VERSION } from './pin';

/**
 * Shared logic for /api/code/* (doc 13 §1): session check, body validation,
 * 100 KB cap, per-user rate limits, the content-hash compile cache, and the
 * one anonymous path (Run on a shared public snippet, by slug only).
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
  compile: z.union([
    z.object({ source }),
    z.object({
      snippetSlug: z.string().regex(/^[A-Za-z0-9]{6,32}$/),
      // The updated_at the viewer saw: refuse to run code they haven't read.
      version: z.string().max(64).optional(),
    }),
  ]),
  reload: z.object({ source, deltaDill: z.string().max(MAX_DELTA_DILL_BYTES) }),
} satisfies Record<CodeKind, z.ZodType>;

export type CodeDeps = {
  userId(): Promise<string | null>;
  /** A currently shared snippet (get_shared_snippet), or null. */
  publicSnippet(
    slug: string
  ): Promise<{ code: string; updatedAt: string } | null>;
  rateLimit(kind: LimitKind, subject: string): Promise<boolean>;
  cacheGet(
    hash: string
  ): Promise<{ result: string; deltaDill: string | null } | null>;
  cachePut(
    hash: string,
    result: string,
    deltaDill: string | null
  ): Promise<void>;
  callService(
    endpoint: ServiceEndpoint,
    body: Record<string, unknown>
  ): Promise<ServiceResult>;
};

export const defaultDeps: CodeDeps = {
  async userId() {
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
  },
  async publicSnippet(slug) {
    const supabase = await createClient();
    const { data } = await supabase.rpc('get_shared_snippet', { p_slug: slug });
    const row = data?.[0];
    return row ? { code: row.code, updatedAt: row.updated_at } : null;
  },
  rateLimit: consumeRateLimit,
  async cacheGet(hash) {
    const { data, error } = await createAdminClient().rpc('compile_cache_get', {
      p_hash: hash,
    });
    if (error) console.error('compile cache get failed:', error.message);
    const row = data?.[0];
    return row ? { result: row.result, deltaDill: row.delta_dill } : null;
  },
  async cachePut(hash, result, deltaDill) {
    const { error } = await createAdminClient().rpc('compile_cache_put', {
      p_hash: hash,
      p_result: result,
      p_delta_dill: deltaDill as string,
    });
    if (error) console.error('compile cache put failed:', error.message);
  },
  callService: callCompileService,
};

export function compileHash(code: string): string {
  return createHash('sha256')
    .update(`${COMPILER_VERSION}\0${code}`)
    .digest('hex');
}

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || req.headers.get('x-real-ip')?.trim() || 'unknown';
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
  let code: string;

  if (kind === 'compile' && typeof body.snippetSlug === 'string') {
    // Shared snippet: the server loads the code; the caller never supplies it.
    if (
      !(await deps.rateLimit(
        userId ? 'compile' : 'compileAnon',
        userId ? `user:${userId}` : `ip:${clientIp(req)}`
      ))
    )
      return json(
        {
          error: 'rate_limited',
          message: 'Too many runs. Wait a minute and try again.',
        },
        429
      );
    const snippet = await deps.publicSnippet(body.snippetSlug);
    if (snippet === null)
      return json({ error: 'not_found', message: 'Snippet not found' }, 404);
    if (typeof body.version === 'string' && body.version !== snippet.updatedAt)
      return json(
        {
          error: 'changed',
          message:
            'This snippet changed since you opened it. Reload the page to read the new code before running it.',
        },
        409
      );
    code = snippet.code;
    if (Buffer.byteLength(code, 'utf8') > MAX_SOURCE_BYTES)
      return json(
        { error: 'too_large', message: 'Code is over the 100 KB limit' },
        413
      );
  } else {
    if (!userId)
      return json(
        { error: 'unauthorized', message: 'Sign in to run code' },
        401
      );
    code = body.source as string;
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
  }

  if (kind === 'compile') {
    const hash = compileHash(code);
    const hit = await deps.cacheGet(hash);
    if (hit)
      return json({
        result: hit.result,
        deltaDill: hit.deltaDill,
        cached: true,
      });

    const out = await deps.callService(ENDPOINT.compile, { source: code });
    if (!out.ok) return serviceError(out);
    const data = out.data as { result: string; deltaDill?: string | null };
    await deps.cachePut(hash, data.result, data.deltaDill ?? null);
    return json({
      result: data.result,
      deltaDill: data.deltaDill ?? null,
      cached: false,
    });
  }

  const out = await deps.callService(ENDPOINT[kind], { ...body, source: code });
  if (!out.ok) return serviceError(out);
  return json(out.data);
}

function serviceError(out: Extract<ServiceResult, { ok: false }>) {
  return out.kind === 'compile'
    ? json({ error: 'compile', message: out.message }, 400)
    : json(
        {
          error: 'unavailable',
          message:
            'The compiler is starting up or unavailable. Try again in a moment.',
        },
        503
      );
}
