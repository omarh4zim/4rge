'use server';

/**
 * Sandbox snippets (doc 13 §3, doc 06 `snippets`). Every action uses the
 * signed-in user's own client, so RLS limits writes to their rows; ids from the
 * client are never trusted beyond that.
 */

import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { consumeRateLimit } from '@/lib/auth/rate-limit';
import { createClient } from '@/lib/supabase/server';

export type SnippetSummary = {
  id: string;
  title: string;
  is_public: boolean;
  share_slug: string | null;
  updated_at: string;
};

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const TOO_MANY = 'You’re saving very fast. Wait a minute, then try again.';
const NOT_SIGNED_IN = 'Your session ended. Sign in again to save.';
const MAX_CODE_CHARS = 99_999; // the table checks length(code) < 100000

const idSchema = z.uuid();
const slugSchema = z.string().regex(/^[A-Za-z0-9]{6,32}$/);
const saveSchema = z.object({
  id: idSchema.nullable(),
  title: z
    .string()
    .trim()
    .min(1, 'Give it a name')
    .max(80, 'Keep the name under 80 characters'),
  code: z.string().max(MAX_CODE_CHARS, 'Code is over the 100 KB limit'),
  forkedFromSlug: slugSchema.nullable().optional(),
});

/** The signed-in, onboarded user (doc 11 gates), or user = null. */
async function sessionClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null };
  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at')
    .eq('id', user.id)
    .maybeSingle();
  return { supabase, user: profile?.onboarded_at ? user : null };
}

const SLUG_ALPHABET =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
function newSlug(length = 10) {
  let s = '';
  for (let i = 0; i < length; i++)
    s += SLUG_ALPHABET[randomInt(SLUG_ALPHABET.length)];
  return s;
}

/** Create (id = null) or update one of your snippets. A fork records its source. */
export async function saveSnippet(input: {
  id: string | null;
  title: string;
  code: string;
  forkedFromSlug?: string | null;
}): Promise<Result<SnippetSummary>> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid snippet',
    };
  const { id, title, code, forkedFromSlug } = parsed.data;

  const { supabase, user } = await sessionClient();
  if (!user) return { ok: false, error: NOT_SIGNED_IN };
  if (!(await consumeRateLimit('snippetWrite', `user:${user.id}`)))
    return { ok: false, error: TOO_MANY };

  const cols = 'id, title, is_public, share_slug, updated_at';
  if (id) {
    const { data, error } = await supabase
      .from('snippets')
      .update({ title, code })
      .eq('id', id)
      .eq('owner_id', user.id)
      .select(cols)
      .maybeSingle();
    if (error || !data)
      return { ok: false, error: "Couldn't save. It may have been deleted." };
    return { ok: true, data };
  }

  let forkedFrom: string | null = null;
  if (forkedFromSlug) {
    // RLS: only a public snippet (or one of your own) is visible here.
    const { data: source } = await supabase
      .from('snippets')
      .select('id')
      .eq('share_slug', forkedFromSlug)
      .maybeSingle();
    forkedFrom = source?.id ?? null;
  }
  const { data, error } = await supabase
    .from('snippets')
    .insert({ owner_id: user.id, title, code, forked_from: forkedFrom })
    .select(cols)
    .single();
  if (error || !data)
    return { ok: false, error: "Couldn't save your snippet. Try again." };
  return { ok: true, data };
}

/** Make a snippet public and give it a share link (the same link if it had one). */
export async function shareSnippet(
  id: string
): Promise<Result<SnippetSummary>> {
  if (!idSchema.safeParse(id).success)
    return { ok: false, error: 'Invalid snippet' };
  const { supabase, user } = await sessionClient();
  if (!user) return { ok: false, error: NOT_SIGNED_IN };
  if (!(await consumeRateLimit('snippetWrite', `user:${user.id}`)))
    return { ok: false, error: TOO_MANY };

  const { data: current } = await supabase
    .from('snippets')
    .select('share_slug')
    .eq('id', id)
    .eq('owner_id', user.id)
    .maybeSingle();
  if (!current) return { ok: false, error: 'Snippet not found' };

  for (let attempt = 0; attempt < 3; attempt++) {
    const slug = current.share_slug ?? newSlug();
    const { data, error } = await supabase
      .from('snippets')
      .update({ is_public: true, share_slug: slug })
      .eq('id', id)
      .eq('owner_id', user.id)
      .select('id, title, is_public, share_slug, updated_at')
      .single();
    if (!error && data) return { ok: true, data };
    if (error?.code !== '23505') break; // anything but a slug collision
  }
  return { ok: false, error: "Couldn't create a share link. Try again." };
}

/** Stop sharing: the link stops working (it comes back if you share again). */
export async function unshareSnippet(
  id: string
): Promise<Result<SnippetSummary>> {
  if (!idSchema.safeParse(id).success)
    return { ok: false, error: 'Invalid snippet' };
  const { supabase, user } = await sessionClient();
  if (!user) return { ok: false, error: NOT_SIGNED_IN };
  const { data, error } = await supabase
    .from('snippets')
    .update({ is_public: false })
    .eq('id', id)
    .eq('owner_id', user.id)
    .select('id, title, is_public, share_slug, updated_at')
    .maybeSingle();
  if (error || !data)
    return { ok: false, error: "Couldn't stop sharing. Try again." };
  return { ok: true, data };
}

export async function deleteSnippet(
  id: string
): Promise<Result<{ id: string }>> {
  if (!idSchema.safeParse(id).success)
    return { ok: false, error: 'Invalid snippet' };
  const { supabase, user } = await sessionClient();
  if (!user) return { ok: false, error: NOT_SIGNED_IN };
  const { data, error } = await supabase
    .from('snippets')
    .delete()
    .eq('id', id)
    .eq('owner_id', user.id)
    .select('id')
    .maybeSingle();
  if (error || !data)
    return { ok: false, error: "Couldn't delete it. Try again." };
  return { ok: true, data };
}
