'use server';

import { z } from 'zod';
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

/** Marks a topic as opened (learning). Teachers previewing leave no trace. */
export async function openTopic(topicId: string): Promise<void> {
  if (!z.uuid().safeParse(topicId).success) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc('open_topic', { p_topic_id: topicId });
  if (error && error.code !== 'P0002')
    console.error('open_topic failed:', error.code, error.message);
}
