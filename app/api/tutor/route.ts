import { z } from 'zod';
import { fail, limited, readJson, sessionUser } from '@/lib/api';
import { aiEnabled, streamText } from '@/lib/ai';
import { tutorSystem } from '@/lib/ai/prompts';
import { createAdminClient } from '@/lib/supabase/admin';
import { loadTutorContext, questionsToday } from '@/lib/tutor/context';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const body = z.object({
  courseId: z.uuid(),
  topicId: z.uuid().nullable().default(null),
  exerciseId: z.uuid().nullable().default(null),
  message: z.string().trim().min(1).max(2000),
  code: z.string().max(100_000).nullable().default(null),
  lastResult: z.string().max(2000).nullable().default(null),
});

/**
 * POST /api/tutor (docs/00-vision.md §5): one student question, answered as a
 * text stream. Quota per class per day, logged for the teacher (anonymized by
 * default), grounded in the class's published material only.
 */
export async function POST(req: Request) {
  const s = await sessionUser();
  if (!s) return fail(401, 'unauthorized', 'Sign in to use the tutor.');
  if (!aiEnabled())
    return fail(503, 'ai', 'The tutor is not set up on this server yet.');
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, 'bad_request', 'Invalid request');
  const b = parsed.data;

  if (await limited('tutor', s.user.id))
    return fail(
      429,
      'rate_limited',
      'Slow down a little: wait a minute, then ask again.'
    );

  const { data: course } = await s.supabase
    .from('courses')
    .select('id, owner_id, tutor_daily_limit')
    .eq('id', b.courseId)
    .maybeSingle();
  if (!course) return fail(404, 'not_found', 'Class not found.');
  const isOwner = course.owner_id === s.user.id;
  if (!isOwner) {
    const used = await questionsToday(s.user.id, b.courseId);
    if (used >= course.tutor_daily_limit)
      return fail(
        429,
        'quota',
        `You've used all ${course.tutor_daily_limit} tutor questions for today. They reset at midnight (UTC).`
      );
  }

  const loaded = await loadTutorContext(s.supabase, {
    courseId: b.courseId,
    topicId: b.topicId,
    exerciseId: b.exerciseId,
    studentCode: b.code,
    lastResult: b.lastResult,
  });
  if (!loaded)
    return fail(404, 'not_found', 'That topic or exercise is not available.');

  // The recent thread for this topic/exercise (the student's own rows).
  let q = s.supabase
    .from('tutor_messages')
    .select('role, content')
    .eq('course_id', b.courseId)
    .order('created_at', { ascending: false })
    .limit(10);
  q = b.exerciseId
    ? q.eq('exercise_id', b.exerciseId)
    : loaded.topicId
      ? q.eq('topic_id', loaded.topicId)
      : q.is('topic_id', null);
  const { data: past } = await q;
  const history = [
    ...(past ?? []).reverse().map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
    { role: 'user' as const, content: b.message },
  ];

  const admin = createAdminClient();
  const row = {
    user_id: s.user.id,
    course_id: b.courseId,
    topic_id: loaded.topicId,
    exercise_id: b.exerciseId,
  };
  await admin
    .from('tutor_messages')
    .insert({ ...row, role: 'user', content: b.message });

  const system = tutorSystem(loaded.context);
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let answer = '';
      try {
        for await (const chunk of streamText({
          system,
          history,
          signal: req.signal,
        })) {
          answer += chunk;
          controller.enqueue(encoder.encode(chunk));
        }
      } catch (e) {
        console.error('tutor stream failed:', e);
        const note = answer
          ? '\n\n_(The answer was cut off. Ask again to continue.)_'
          : "Sorry, I couldn't answer right now. Try again in a moment.";
        answer += note;
        controller.enqueue(encoder.encode(note));
      } finally {
        if (answer.trim())
          await admin
            .from('tutor_messages')
            .insert({
              ...row,
              role: 'assistant',
              content: answer.slice(0, 20_000),
            });
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Questions-Left': isOwner
        ? 'unlimited'
        : String(
            Math.max(
              0,
              course.tutor_daily_limit -
                (await questionsToday(s.user.id, b.courseId))
            )
          ),
    },
  });
}
