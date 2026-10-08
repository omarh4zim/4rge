import { z } from 'zod';
import {
  errorResponse,
  fail,
  json,
  limited,
  readJson,
  sessionUser,
} from '@/lib/api';
import { aiEnabled, generateJson } from '@/lib/ai';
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

/** POST /api/ai/feedback: feedback on an "Explain it" answer (no pass/fail grade). */
export async function POST(req: Request) {
  const s = await sessionUser();
  if (!s) return fail(401, 'unauthorized', 'Sign in first.');
  if (!aiEnabled())
    return fail(503, 'ai', 'AI is not set up on this server yet.');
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
  try {
    const ctx = await loadClassContext(
      s.supabase,
      x.course_id,
      x.topics?.lectures?.position
    );
    const feedback = await generateJson({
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
    const { data: level } = await s.supabase.rpc('record_attempt', {
      p_exercise_id: x.id,
      p_passed: feedback.verdict === 'good',
      p_code: b.answer,
      p_summary: `Explain it: ${feedback.verdict}`,
    });
    return json({ ...feedback, level: level ?? null });
  } catch (e) {
    return errorResponse(e);
  }
}
