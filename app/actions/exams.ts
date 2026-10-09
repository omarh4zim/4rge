'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const resultSchema = z
  .array(
    z.object({
      exercise_id: z.uuid(),
      topic_id: z.uuid(),
      passed: z.boolean(),
      skipped: z.boolean().optional(),
    })
  )
  .max(40);

/** Saves one exam-prep run; the RPC computes totals and checks access. */
export async function recordExamAttempt(
  examId: string,
  results: z.input<typeof resultSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = resultSchema.safeParse(results);
  if (!z.uuid().safeParse(examId).success || !parsed.success)
    return { ok: false, error: 'Invalid results.' };
  const supabase = await createClient();
  const { error } = await supabase.rpc('record_exam_attempt', {
    p_exam_id: examId,
    p_results: parsed.data,
  });
  if (error) {
    console.error('record_exam_attempt failed:', error.code, error.message);
    return {
      ok: false,
      error: "Your result wasn't saved, but the review below is still yours.",
    };
  }
  return { ok: true };
}
