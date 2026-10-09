'use server';

import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export type AttemptResult =
  | { ok: true; level: 'new' | 'learning' | 'got_it' | null }
  | { ok: false; error: string };

const attemptSchema = z.object({
  exerciseId: z.uuid(),
  passed: z.boolean(),
  code: z.string().max(100_000),
  summary: z.string().max(2000).nullable(),
});

/**
 * Records one Check (practice only, docs/00-vision.md §1). The RPC re-checks
 * that the student can see the exercise and updates their topic level.
 */
export async function recordAttempt(
  input: z.input<typeof attemptSchema>
): Promise<AttemptResult> {
  const parsed = attemptSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid attempt.' };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('record_attempt', {
    p_exercise_id: parsed.data.exerciseId,
    p_passed: parsed.data.passed,
    p_code: parsed.data.code,
    p_summary: parsed.data.summary ?? '',
  });
  if (error) {
    if (error.code === 'RL429')
      return {
        ok: false,
        error: 'Too many checks this hour. Take a short break.',
      };
    console.error('record_attempt failed:', error.code, error.message);
    return { ok: false, error: "Your result wasn't saved. Try again." };
  }
  return { ok: true, level: data };
}

export type HintResult =
  | { ok: true; hint: string; total: number }
  | { ok: false; error: string; needFailures?: number };

/**
 * The hint ladder (docs/00-vision.md §4): hint 1 any time, hint 2 after one
 * failed Check, hint 3 after two. Hints live with the secrets, so the server
 * checks visibility (RLS) and the student's failures before revealing one.
 */
export async function revealHint(
  exerciseId: string,
  n: number
): Promise<HintResult> {
  if (!z.uuid().safeParse(exerciseId).success || ![1, 2, 3].includes(n))
    return { ok: false, error: 'Invalid hint.' };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in first.' };
  const { data: x } = await supabase
    .from('exercises')
    .select('id, course_id, courses(owner_id)')
    .eq('id', exerciseId)
    .maybeSingle();
  if (!x) return { ok: false, error: 'Exercise not found.' };
  const isOwner = x.courses?.owner_id === user.id;
  if (!isOwner && n > 1) {
    const { count } = await supabase
      .from('attempts')
      .select('id', { count: 'exact', head: true })
      .eq('exercise_id', exerciseId)
      .eq('user_id', user.id)
      .eq('passed', false);
    if ((count ?? 0) < n - 1)
      return {
        ok: false,
        error: `Try Check ${n - 1 - (count ?? 0) === 1 ? 'once more' : 'a couple more times'} first. This hint opens after ${n - 1} failed ${n - 1 === 1 ? 'Check' : 'Checks'}.`,
        needFailures: n - 1,
      };
  }
  const { data: secret } = await createAdminClient()
    .from('exercise_secrets')
    .select('hints')
    .eq('exercise_id', exerciseId)
    .maybeSingle();
  const hints = Array.isArray(secret?.hints)
    ? (secret.hints as unknown[]).map(String)
    : [];
  const hint = hints[n - 1];
  if (!hint)
    return { ok: false, error: 'No more hints for this one. Ask the tutor.' };
  return { ok: true, hint, total: hints.length };
}

/** Marks a topic as opened (learning). Teachers previewing leave no trace. */
export async function openTopic(topicId: string): Promise<void> {
  if (!z.uuid().safeParse(topicId).success) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc('open_topic', { p_topic_id: topicId });
  if (error && error.code !== 'P0002')
    console.error('open_topic failed:', error.code, error.message);
}
