import { z } from 'zod';
import {
  errorResponse,
  fail,
  json,
  limited,
  readJson,
  sessionUser,
} from '@/lib/api';
import { AiError, aiEnabled, generateJson } from '@/lib/ai';
import { explainFeedbackPrompt } from '@/lib/ai/prompts';
import { ExplainFeedbackSchema } from '@/lib/ai/schemas';
import { createAdminClient } from '@/lib/supabase/admin';
import { loadClassContext } from '@/lib/teach/context';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const body = z.object({
  exerciseId: z.uuid(),
  answer: z.string().trim().min(10, 'Write a sentence or two.').max(4000),
});

/**
 * POST /api/ai/feedback: feedback on an "Explain it" answer (no pass/fail
 * grade). The answer is saved even when there is no AI feedback (no key, or
 * the free quota ran out), so the student can still finish the topic.
 */
export async function POST(req: Request) {
  const s = await sessionUser();
  if (!s) return fail(401, 'unauthorized', 'Sign in first.');
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success)
    return fail(
      400,
      'bad_request',
      parsed.error.issues[0]?.message ?? 'Invalid request'
    );
  if (await limited('explain', s.user.id))
    return fail(429, 'rate_limited', 'Too many requests this hour.');
  const b = parsed.data;

  const { data: x } = await s.supabase
    .from('exercises')
    .select(
      'id, kind, prompt, starter_code, course_id, topics(lectures(position))'
    )
    .eq('id', b.exerciseId)
    .maybeSingle();
  if (!x || x.kind !== 'explain')
    return fail(404, 'not_found', 'Exercise not found.');
  const { data: secret } = await createAdminClient()
    .from('exercise_secrets')
    .select('solution')
    .eq('exercise_id', x.id)
    .maybeSingle();
  let feedback: { verdict: string; feedback: string } | null = null;
  if (aiEnabled()) {
    try {
      const ctx = await loadClassContext(
        s.supabase,
        x.course_id,
        x.topics?.lectures?.position
      );
      feedback = await generateJson({
        task: 'explainFeedback',
        schema: ExplainFeedbackSchema,
        ...explainFeedbackPrompt({
          ctx,
          question: x.prompt,
          code: x.starter_code,
          modelAnswer: secret?.solution ?? '',
          studentAnswer: b.answer,
        }),
        maxOutputTokens: 2048,
      });
    } catch (e) {
      if (!(e instanceof AiError)) return errorResponse(e);
    }
  }
  try {
    const { data: level } = await s.supabase.rpc('record_attempt', {
      p_exercise_id: x.id,
      p_passed: feedback?.verdict === 'good',
      p_code: b.answer,
      p_summary: feedback
        ? `Explain it: ${feedback.verdict}`
        : 'Explain it: saved without feedback',
    });
    return json(
      feedback
        ? { ...feedback, level: level ?? null }
        : {
            verdict: 'saved',
            feedback:
              "Your answer is saved. Feedback isn't available right now, so compare it with the sections above or ask the tutor later.",
            level: level ?? null,
          }
    );
  } catch (e) {
    return errorResponse(e);
  }
}
