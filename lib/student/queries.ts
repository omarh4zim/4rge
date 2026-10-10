import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Level } from '@/components/ui/panel';
import type { Database } from '@/lib/supabase/types';

/**
 * Read models for the student screens. Everything runs with the student's
 * own client, so RLS decides what exists: unpublished lectures/topics and
 * other classes simply aren't returned. Owners previewing see drafts too.
 */

type Client = SupabaseClient<Database>;

export type ClassCard =
  Database['public']['Functions']['my_classes']['Returns'][number];

export async function myClasses(supabase: Client) {
  const { data, error } = await supabase.rpc('my_classes');
  return { classes: (data ?? []) as ClassCard[], error };
}

export type MapTopic = {
  id: string;
  title: string;
  summary: string | null;
  position: number;
  status: 'draft' | 'published';
  level: Level;
  updatedAt: string | null;
};

export type MapLecture = {
  id: string;
  label: string;
  title: string;
  summary: string | null;
  position: number;
  status: 'draft' | 'published';
  publishedAt: string | null;
  /** Published within the last 7 days. */
  fresh: boolean;
  topics: MapTopic[];
};

export async function classMap(
  supabase: Client,
  classId: string,
  userId: string
) {
  const [
    { data: course, error },
    { data: lectures },
    { data: progress },
    { data: exams },
  ] = await Promise.all([
    supabase
      .from('courses')
      .select('id, title, code_label, term, owner_id, tutor_daily_limit')
      .eq('id', classId)
      .maybeSingle(),
    supabase
      .from('lectures')
      .select(
        'id, label, title, summary, position, status, published_at, topics(id, title, summary, position, status)'
      )
      .eq('course_id', classId)
      .order('position'),
    supabase
      .from('topic_progress')
      .select('topic_id, level, updated_at')
      .eq('course_id', classId)
      .eq('user_id', userId),
    supabase
      .from('exams')
      .select('id, title, exam_date, status, lecture_ids, question_count')
      .eq('course_id', classId)
      .order('exam_date', { nullsFirst: false }),
  ]);
  if (error) return { error } as const;
  if (!course) return { notFound: true } as const;

  const levels = new Map((progress ?? []).map((p) => [p.topic_id, p]));
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const map: MapLecture[] = (lectures ?? []).map((l) => ({
    id: l.id,
    label: l.label ?? `Lecture ${l.position}`,
    title: l.title,
    summary: l.summary,
    position: l.position,
    status: l.status,
    publishedAt: l.published_at,
    fresh: Boolean(l.published_at && Date.parse(l.published_at) > weekAgo),
    topics: [...(l.topics ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((t) => ({
        id: t.id,
        title: t.title,
        summary: t.summary,
        position: t.position,
        status: t.status,
        level: (levels.get(t.id)?.level ?? 'new') as Level,
        updatedAt: levels.get(t.id)?.updated_at ?? null,
      })),
  }));

  // Continue: the topic you touched most recently that isn't done yet,
  // otherwise the first new topic in lecture order.
  const all = map.flatMap((l) => l.topics.map((t) => ({ ...t, lecture: l })));
  const learning = all
    .filter((t) => t.level === 'learning' && t.updatedAt)
    .sort((a, b) => (b.updatedAt! > a.updatedAt! ? 1 : -1))[0];
  const firstNew = all.find((t) => t.level === 'new');
  const next = learning ?? firstNew ?? null;

  return {
    course,
    isOwner: course.owner_id === userId,
    lectures: map,
    exams: exams ?? [],
    next: next
      ? {
          topicId: next.id,
          title: next.title,
          lectureLabel: next.lecture.label,
          level: next.level,
        }
      : null,
    totals: {
      topics: all.length,
      got: all.filter((t) => t.level === 'got_it').length,
      learning: all.filter((t) => t.level === 'learning').length,
    },
  } as const;
}

export type TopicSection = { heading: string; body: string; slides: number[] };
export type QuickCheck = {
  question: string;
  choices: string[];
  answer: number;
  why: string;
  /** The section (1-based) this check tests; it is asked right after it. */
  section?: number;
};
export type Word = { term: string; meaning: string };
export type Bridge = { lecture_label: string; title: string; why: string };
export type WalkStep = { from: number; to: number; text: string };
export type Predict = {
  question: string;
  choices: string[];
  answer: number;
  why: string;
};

export async function topicRoom(
  supabase: Client,
  classId: string,
  topicId: string,
  userId: string
) {
  const { data: topic, error } = await supabase
    .from('topics')
    .select(
      'id, course_id, title, summary, content, bridges, status, slide_from, slide_to, position, lecture_id, lectures(id, label, title, position, status)'
    )
    .eq('id', topicId)
    .maybeSingle();
  if (error) return { error } as const;
  if (!topic || topic.course_id !== classId) return { notFound: true } as const;

  const [
    { data: examples },
    { data: exercises },
    { data: attempts },
    { data: siblings },
    { data: progress },
    { data: slides },
    { data: course },
  ] = await Promise.all([
    supabase
      .from('examples')
      .select(
        'id, title, code, runtime, origin, slides, walkthrough, predict, stdin, compile_ok, compile_error, original_code, position'
      )
      .eq('topic_id', topicId)
      .order('position'),
    supabase
      .from('exercises')
      .select('id, kind, title, difficulty, origin, position, runtime')
      .eq('topic_id', topicId)
      .order('position'),
    supabase
      .from('attempts')
      .select('exercise_id, passed')
      .eq('topic_id', topicId)
      .eq('user_id', userId),
    supabase
      .from('topics')
      .select('id, title, position')
      .eq('lecture_id', topic.lecture_id)
      .order('position'),
    supabase
      .from('topic_progress')
      .select('level')
      .eq('topic_id', topicId)
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('lecture_slides')
      .select('number, text')
      .eq('lecture_id', topic.lecture_id)
      .gte('number', topic.slide_from ?? 1)
      .lte('number', topic.slide_to ?? 999)
      .order('number'),
    supabase
      .from('courses')
      .select('id, title, owner_id, tutor_daily_limit')
      .eq('id', classId)
      .maybeSingle(),
  ]);

  const tried = new Map<string, 'passed' | 'tried'>();
  for (const a of attempts ?? []) {
    if (a.passed) tried.set(a.exercise_id, 'passed');
    else if (!tried.has(a.exercise_id)) tried.set(a.exercise_id, 'tried');
  }
  const content = (topic.content ?? {}) as {
    sections?: TopicSection[];
    checks?: QuickCheck[];
    words?: Word[];
    example_sections?: (number | null)[];
  };
  const idx = (siblings ?? []).findIndex((s) => s.id === topicId);
  const lecture = topic.lectures!;
  // This student's level on every topic of the lecture (the topic list beside the lesson).
  const { data: levels } = await supabase
    .from('topic_progress')
    .select('topic_id, level')
    .eq('user_id', userId)
    .in(
      'topic_id',
      (siblings ?? []).map((s) => s.id)
    );
  const levelOf = new Map(
    (levels ?? []).map((l) => [l.topic_id, l.level as Level])
  );
  return {
    course: course!,
    isOwner: course?.owner_id === userId,
    topic: {
      id: topic.id,
      title: topic.title,
      summary: topic.summary,
      status: topic.status,
      sections: content.sections ?? [],
      checks: content.checks ?? [],
      words: content.words ?? [],
      bridges: (topic.bridges ?? []) as Bridge[],
      level: (progress?.level ?? 'new') as Level,
    },
    lecture: {
      id: lecture.id,
      label: lecture.label ?? `Lecture ${lecture.position}`,
      title: lecture.title,
      status: lecture.status,
    },
    slides: slides ?? [],
    examples: (examples ?? []).map((e, i) => ({
      ...e,
      section: content.example_sections?.[i] ?? null,
      walkthrough: (e.walkthrough ?? []) as WalkStep[],
      predict: (e.predict ?? null) as Predict | null,
    })),
    exercises: (exercises ?? []).map((x) => ({
      ...x,
      state: tried.get(x.id) ?? 'new',
    })),
    lectureTopics: (siblings ?? []).map((s) => ({
      id: s.id,
      title: s.title,
      level: levelOf.get(s.id) ?? ('new' as Level),
    })),
    position: idx + 1,
    prev: idx > 0 ? siblings![idx - 1] : null,
    next:
      idx >= 0 && idx < (siblings?.length ?? 0) - 1 ? siblings![idx + 1] : null,
  } as const;
}

export type TopicRoomData = Exclude<
  Awaited<ReturnType<typeof topicRoom>>,
  { error: unknown } | { notFound: true }
>;

export async function exerciseView(
  supabase: Client,
  classId: string,
  exerciseId: string,
  userId: string
) {
  const { data: x, error } = await supabase
    .from('exercises')
    .select(
      'id, course_id, topic_id, kind, title, prompt, starter_code, runtime, difficulty, stdin, origin, topics(id, title, lecture_id, lectures(label, position))'
    )
    .eq('id', exerciseId)
    .maybeSingle();
  if (error) return { error } as const;
  if (!x || x.course_id !== classId) return { notFound: true } as const;
  const [{ data: attempts }, { data: siblings }, { data: course }] =
    await Promise.all([
      supabase
        .from('attempts')
        .select('passed, summary, created_at')
        .eq('exercise_id', exerciseId)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('exercises')
        .select('id, title, position, kind')
        .eq('topic_id', x.topic_id)
        .order('position'),
      supabase
        .from('courses')
        .select('id, title, owner_id, tutor_daily_limit')
        .eq('id', classId)
        .maybeSingle(),
    ]);
  const failures = (attempts ?? []).filter((a) => !a.passed).length;
  const idx = (siblings ?? []).findIndex((s) => s.id === exerciseId);
  return {
    course: course!,
    exercise: x,
    topic: x.topics!,
    lectureLabel:
      x.topics?.lectures?.label ??
      `Lecture ${x.topics?.lectures?.position ?? ''}`,
    passed: (attempts ?? []).some((a) => a.passed),
    failures,
    lastSummary: attempts?.[0]?.summary ?? null,
    next:
      idx >= 0 && idx < (siblings?.length ?? 0) - 1 ? siblings![idx + 1] : null,
  } as const;
}
