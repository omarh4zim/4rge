import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  ReviewEditor,
  type ReviewTopic,
} from '@/components/teach/review/ReviewEditor';
import { requireClassOwner } from '@/lib/teach/guard';
import type {
  Bridge,
  Predict,
  QuickCheck,
  TopicSection,
  WalkStep,
} from '@/lib/student/queries';

export const metadata: Metadata = { title: 'Review lecture' };
export const dynamic = 'force-dynamic';

export default async function ReviewLecturePage({
  params,
  searchParams,
}: {
  params: Promise<{ classId: string; lectureId: string }>;
  searchParams: Promise<{ topic?: string }>;
}) {
  const [{ classId, lectureId }, sp] = await Promise.all([
    params,
    searchParams,
  ]);
  if (!/^[0-9a-f-]{36}$/.test(lectureId)) notFound();
  const { supabase } = await requireClassOwner(classId);

  const { data: lecture } = await supabase
    .from('lectures')
    .select(
      'id, course_id, position, label, title, status, import_status, slide_count'
    )
    .eq('id', lectureId)
    .maybeSingle();
  if (!lecture || lecture.course_id !== classId) notFound();

  const { data: topics } = await supabase
    .from('topics')
    .select('id, title, position, status, gen_status, gen_error')
    .eq('lecture_id', lectureId)
    .order('position');
  const selectedId = topics?.some((t) => t.id === sp.topic)
    ? sp.topic!
    : (topics?.[0]?.id ?? null);

  let selected: ReviewTopic | null = null;
  if (selectedId) {
    const [{ data: t }, { data: examples }, { data: exercises }] =
      await Promise.all([
        supabase
          .from('topics')
          .select(
            'id, title, summary, status, gen_status, gen_error, content, bridges, slide_from, slide_to'
          )
          .eq('id', selectedId)
          .maybeSingle(),
        supabase
          .from('examples')
          .select(
            'id, title, code, runtime, origin, slides, walkthrough, predict, stdin, compile_ok, compile_error, original_code'
          )
          .eq('topic_id', selectedId)
          .order('position'),
        supabase
          .from('exercises')
          .select(
            'id, kind, title, prompt, starter_code, runtime, difficulty, origin, stdin, verified'
          )
          .eq('topic_id', selectedId)
          .order('position'),
      ]);
    if (t) {
      const content = (t.content ?? {}) as {
        sections?: TopicSection[];
        checks?: QuickCheck[];
      };
      const { data: slides } = await supabase
        .from('lecture_slides')
        .select('number, text')
        .eq('lecture_id', lectureId)
        .gte('number', t.slide_from ?? 1)
        .lte('number', t.slide_to ?? 999)
        .order('number');
      selected = {
        id: t.id,
        title: t.title,
        summary: t.summary ?? '',
        status: t.status,
        genStatus: t.gen_status,
        genError: t.gen_error,
        sections: content.sections ?? [],
        checks: content.checks ?? [],
        bridges: (t.bridges ?? []) as Bridge[],
        slideRange: [t.slide_from, t.slide_to],
        slides: slides ?? [],
        examples: (examples ?? []).map((e) => ({
          ...e,
          walkthrough: (e.walkthrough ?? []) as WalkStep[],
          predict: (e.predict ?? null) as Predict | null,
        })),
        exercises: exercises ?? [],
      };
    }
  }

  return (
    <ReviewEditor
      classId={classId}
      lecture={{
        id: lecture.id,
        label: lecture.label ?? `Lecture ${lecture.position}`,
        title: lecture.title,
        status: lecture.status,
        importStatus: lecture.import_status,
      }}
      topics={(topics ?? []).map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        genStatus: t.gen_status,
        hasProblems: Boolean(t.gen_error),
      }))}
      selected={selected}
    />
  );
}
