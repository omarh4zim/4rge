import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { TutorContext } from '@/lib/ai/prompts';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Database } from '@/lib/supabase/types';
import { loadClassContext } from '@/lib/teach/context';

type Client = SupabaseClient<Database>;

type Section = { heading: string; body: string };

export function understandText(content: unknown): string {
  const c = (content ?? {}) as { sections?: Section[] };
  return (c.sections ?? [])
    .map((s) => `## ${s.heading}\n${s.body}`)
    .join('\n\n');
}

/**
 * Everything the tutor may use, read with the STUDENT's client (RLS: only
 * published content of classes they joined). The reference solution comes
 * from the service role and only ever goes into the system prompt.
 */
export async function loadTutorContext(
  supabase: Client,
  opts: {
    courseId: string;
    topicId: string | null;
    exerciseId: string | null;
    studentCode: string | null;
    lastResult: string | null;
  }
): Promise<{ context: TutorContext; topicId: string | null } | null> {
  const { data: course } = await supabase
    .from('courses')
    .select('id')
    .eq('id', opts.courseId)
    .maybeSingle();
  if (!course) return null;

  let exercise: TutorContext['exercise'] = null;
  let topicId = opts.topicId;
  if (opts.exerciseId) {
    const { data: x } = await supabase
      .from('exercises')
      .select('id, topic_id, course_id, title, prompt, kind')
      .eq('id', opts.exerciseId)
      .maybeSingle();
    if (!x || x.course_id !== opts.courseId) return null;
    exercise = { title: x.title, prompt: x.prompt, kind: x.kind };
    topicId = x.topic_id;
  }

  let topic: TutorContext['topic'] = null;
  let lecture: { id: string; position: number; label: string | null } | null =
    null;
  let range: [number, number] | null = null;
  if (topicId) {
    const { data: t } = await supabase
      .from('topics')
      .select(
        'id, course_id, title, content, slide_from, slide_to, lectures(id, position, label)'
      )
      .eq('id', topicId)
      .maybeSingle();
    if (!t || t.course_id !== opts.courseId) return null;
    lecture = t.lectures;
    topic = {
      lectureLabel: lecture?.label ?? `Lecture ${lecture?.position ?? ''}`,
      title: t.title,
      understand: understandText(t.content),
    };
    range = [t.slide_from ?? 1, t.slide_to ?? 999];
  }

  const ctx = await loadClassContext(
    supabase,
    opts.courseId,
    lecture?.position
  );

  // The topic's slides (plus neighbours); without a topic, the latest lecture.
  const slides: TutorContext['slides'] = [];
  if (lecture && range) {
    const { data } = await supabase
      .from('lecture_slides')
      .select('number, text')
      .eq('lecture_id', lecture.id)
      .gte('number', Math.max(1, range[0] - 2))
      .lte('number', range[1] + 2)
      .order('number');
    slides.push({ label: topic!.lectureLabel, slides: data ?? [] });
  }

  let referenceSolution: string | null = null;
  if (opts.exerciseId) {
    const { data } = await createAdminClient()
      .from('exercise_secrets')
      .select('solution')
      .eq('exercise_id', opts.exerciseId)
      .maybeSingle();
    referenceSolution = data?.solution || null;
  }

  return {
    topicId,
    context: {
      ctx,
      topic,
      slides,
      exercise,
      studentCode: opts.studentCode,
      lastResult: opts.lastResult,
      referenceSolution,
    },
  };
}

/** Questions this student already asked in this class today (UTC). */
export async function questionsToday(userId: string, courseId: string) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const { count } = await createAdminClient()
    .from('tutor_messages')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .eq('role', 'user')
    .gte('created_at', start.toISOString());
  return count ?? 0;
}
