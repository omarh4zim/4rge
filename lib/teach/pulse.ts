import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;

const DAY = 24 * 60 * 60 * 1000;

/**
 * One week of a class's practice, read with the OWNER's client (RLS: owners
 * see their class's attempts, progress and flags). Names only come from the
 * roster RPC; nothing here is sent to the AI with a name attached.
 */
export async function pulseData(
  supabase: Client,
  classId: string,
  now = Date.now()
) {
  const since = new Date(now - 7 * DAY).toISOString();
  const [
    roster,
    attempts,
    progress,
    topics,
    exercises,
    questions,
    flags,
    report,
  ] = await Promise.all([
    supabase.rpc('class_roster', { p_course_id: classId }),
    supabase
      .from('attempts')
      .select('user_id, exercise_id, topic_id, passed, summary, created_at')
      .eq('course_id', classId)
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(5000),
    supabase
      .from('topic_progress')
      .select('user_id, topic_id, level, updated_at')
      .eq('course_id', classId),
    supabase
      .from('topics')
      .select('id, title, status, lectures(label, position)')
      .eq('course_id', classId),
    supabase
      .from('exercises')
      .select('id, title, kind, topic_id')
      .eq('course_id', classId),
    supabase.rpc('tutor_questions', { p_course_id: classId, p_since: since }),
    supabase
      .from('flags')
      .select('id, note, created_at, topic_id, status')
      .eq('course_id', classId)
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('pulse_reports')
      .select('id, content, created_at, period_start, period_end')
      .eq('course_id', classId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const students = (roster.data ?? []).filter((r) => r.status === 'active');
  const topicTitle = new Map((topics.data ?? []).map((t) => [t.id, t]));
  const exerciseById = new Map((exercises.data ?? []).map((x) => [x.id, x]));
  const tries = attempts.data ?? [];

  const activeIds = new Set([
    ...tries.map((a) => a.user_id),
    ...(progress.data ?? [])
      .filter((p) => p.updated_at >= since)
      .map((p) => p.user_id),
  ]);

  // Hardest exercises: most failed attempts, with at least 3 tries this week.
  const byExercise = new Map<
    string,
    { tries: number; fails: number; students: Set<string>; samples: string[] }
  >();
  for (const a of tries) {
    const e = byExercise.get(a.exercise_id) ?? {
      tries: 0,
      fails: 0,
      students: new Set(),
      samples: [],
    };
    e.tries++;
    if (!a.passed) {
      e.fails++;
      if (a.summary && e.samples.length < 4)
        e.samples.push(a.summary.slice(0, 300));
    }
    e.students.add(a.user_id);
    byExercise.set(a.exercise_id, e);
  }
  const hardest = [...byExercise.entries()]
    .filter(([, e]) => e.tries >= 3 && e.fails > 0)
    .map(([id, e]) => {
      const x = exerciseById.get(id);
      const t = x ? topicTitle.get(x.topic_id) : undefined;
      return {
        id,
        title: x?.title ?? 'Exercise',
        topicId: x?.topic_id ?? null,
        topic: t?.title ?? '',
        lecture: t?.lectures?.label ?? '',
        tries: e.tries,
        failRate: e.fails / e.tries,
        students: e.students.size,
        samples: e.samples,
      };
    })
    .sort((a, b) => b.failRate * b.students - a.failRate * a.students)
    .slice(0, 6);

  // Falling behind: no activity this week, then fewest topics got.
  const got = new Map<string, number>();
  for (const p of progress.data ?? [])
    if (p.level === 'got_it') got.set(p.user_id, (got.get(p.user_id) ?? 0) + 1);
  const behind = students
    .filter((s) => !activeIds.has(s.user_id))
    .map((s) => ({
      userId: s.user_id,
      username: s.username,
      displayName: s.display_name,
      got: got.get(s.user_id) ?? 0,
    }))
    .sort((a, b) => a.got - b.got)
    .slice(0, 10);

  return {
    students: students.length,
    active: students.filter((s) => activeIds.has(s.user_id)).length,
    tries: tries.length,
    passes: tries.filter((a) => a.passed).length,
    hardest,
    behind,
    questions: (questions.data ?? []).map((q) => ({
      id: q.id,
      at: q.created_at,
      content: q.content,
      student: q.student,
      topic: q.topic_id ? (topicTitle.get(q.topic_id)?.title ?? null) : null,
    })),
    flags: (flags.data ?? []).map((f) => ({
      ...f,
      topic: topicTitle.get(f.topic_id)?.title ?? '',
    })),
    report: report.data,
    publishedTopics: (topics.data ?? []).filter((t) => t.status === 'published')
      .length,
  };
}

export type PulseData = Awaited<ReturnType<typeof pulseData>>;

/** What the AI sees: counts and questions, never names. */
export function pulseForAi(d: PulseData) {
  return {
    students: d.students,
    activeThisWeek: d.active,
    checksThisWeek: d.tries,
    passedChecks: d.passes,
    hardestExercises: d.hardest.map((h) => ({
      exercise: h.title,
      topic: h.topic,
      lecture: h.lecture,
      failRate: Math.round(h.failRate * 100) + '%',
      studentsTrying: h.students,
      sampleFailures: h.samples,
    })),
    tutorQuestions: d.questions
      .slice(0, 120)
      .map((q) => ({ topic: q.topic, question: q.content.slice(0, 400) })),
    openFlags: d.flags.map((f) => ({ topic: f.topic, note: f.note })),
    studentsInactiveThisWeek: d.behind.length,
  };
}
