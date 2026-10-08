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
import { explainErrorPrompt } from '@/lib/ai/prompts';
import { ExplainErrorSchema } from '@/lib/ai/schemas';
import { loadClassContext } from '@/lib/teach/context';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const body = z.object({
  courseId: z.uuid(),
  topicId: z.uuid().nullable().default(null),
  code: z.string().max(100_000),
  problem: z.string().min(1).max(4000),
});

/** POST /api/ai/explain: a compiler error or failed check, in plain English. */
export async function POST(req: Request) {
  const s = await sessionUser();
  if (!s) return fail(401, 'unauthorized', 'Sign in first.');
  if (!aiEnabled())
    return fail(503, 'ai', 'AI is not set up on this server yet.');
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, 'bad_request', 'Invalid request');
  if (await limited('explain', s.user.id))
    return fail(
      429,
      'rate_limited',
      'Too many explanations this hour. Ask the tutor instead.'
    );
  const b = parsed.data;

  const { data: course } = await s.supabase
    .from('courses')
    .select('id')
    .eq('id', b.courseId)
    .maybeSingle();
  if (!course) return fail(404, 'not_found', 'Class not found.');
  let topicTitle: string | null = null;
  let position: number | undefined;
  if (b.topicId) {
    const { data: t } = await s.supabase
      .from('topics')
      .select('title, lectures(position)')
      .eq('id', b.topicId)
      .maybeSingle();
    topicTitle = t?.title ?? null;
    position = t?.lectures?.position;
  }
  try {
    const ctx = await loadClassContext(s.supabase, b.courseId, position);
    return json(
      await generateJson({
        task: 'explainError',
        schema: ExplainErrorSchema,
        ...explainErrorPrompt({
          ctx,
          topicTitle,
          code: b.code,
          problem: b.problem,
        }),
        maxOutputTokens: 2048,
      })
    );
  } catch (e) {
    return errorResponse(e);
  }
}
