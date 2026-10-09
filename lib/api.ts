import 'server-only';
import { NextResponse } from 'next/server';
import { AiError } from '@/lib/ai';
import { consumeRateLimit, type LimitKind } from '@/lib/auth/rate-limit';
import { createClient } from '@/lib/supabase/server';
import { ImportError } from '@/lib/teach/import';

/** Shared bits for JSON route handlers. */

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export function fail(status: number, error: string, message: string) {
  return json({ error, message }, status);
}

/** The signed-in, onboarded user and their own Supabase client, or null. */
export async function sessionUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at, account_type, username')
    .eq('id', data.user.id)
    .maybeSingle();
  if (!profile?.onboarded_at) return null;
  return { supabase, user: data.user, profile };
}

export async function limited(kind: LimitKind, userId: string) {
  return !(await consumeRateLimit(kind, `user:${userId}`));
}

/** Maps our typed errors to responses; anything else is a 500. */
export function errorResponse(e: unknown) {
  if (e instanceof ImportError) return fail(e.status, 'import', e.message);
  if (e instanceof AiError) {
    const status =
      e.kind === 'quota' || e.kind === 'daily'
        ? 429
        : e.kind === 'config'
          ? 503
          : 502;
    return fail(
      status,
      e.kind === 'daily' ? 'ai_daily' : 'ai',
      e.kind === 'config' ? 'AI is not set up on this server yet.' : e.message
    );
  }
  console.error(e);
  return fail(500, 'server', 'Something went wrong. Try again.');
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}
