import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
  ExamRunner,
  type ExamQuestion,
} from '@/components/student/exam/ExamRunner';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { requireOnboardedUser } from '@/lib/auth/require-user';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Exam prep' };

function shuffle<T>(a: T[]): T[] {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default async function ExamPage({
  params,
}: {
  params: Promise<{ classId: string; examId: string }>;
}) {
  const { classId, examId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(classId) || !/^[0-9a-f-]{36}$/.test(examId))
    notFound();
  const { supabase, user } = await requireOnboardedUser();
  const { data: exam, error } = await supabase
    .from('exams')
    .select(
      'id, course_id, title, exam_date, lecture_ids, question_count, status, courses(title, owner_id)'
    )
    .eq('id', examId)
    .maybeSingle();
  if (error)
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState>
          This exam set didn&apos;t load. Refresh to try again.
        </ErrorState>
      </div>
    );
  if (!exam || exam.course_id !== classId) notFound();

  // Exercises from the covered lectures that a student can see (RLS).
  const { data: topics } = await supabase
    .from('topics')
    .select('id, title, lecture_id, lectures(label, position)')
    .eq('course_id', classId)
    .in(
      'lecture_id',
      exam.lecture_ids.length
        ? exam.lecture_ids
        : ['00000000-0000-0000-0000-000000000000']
    );
  const topicById = new Map((topics ?? []).map((t) => [t.id, t]));
  const { data: exercises } = topicById.size
    ? await supabase
        .from('exercises')
        .select(
          'id, topic_id, kind, title, prompt, starter_code, runtime, stdin'
        )
        .in('topic_id', [...topicById.keys()])
        .in('kind', ['predict', 'fix', 'fill', 'write', 'build'])
    : { data: [] };

  const questions: ExamQuestion[] = shuffle(exercises ?? [])
    .slice(0, exam.question_count)
    .map((x) => {
      const t = topicById.get(x.topic_id)!;
      return {
        id: x.id,
        topicId: x.topic_id,
        topicTitle: t.title,
        lectureLabel:
          t.lectures?.label ?? `Lecture ${t.lectures?.position ?? ''}`,
        kind: x.kind as ExamQuestion['kind'],
        title: x.title,
        prompt: x.prompt,
        starterCode: x.starter_code,
        runtime: x.runtime,
        stdin: x.stdin,
      };
    });

  const lectures = [
    ...new Set((topics ?? []).map((t) => t.lectures?.label).filter(Boolean)),
  ];
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">
      <Link
        href={`/c/${classId}`}
        className="inline-flex items-center gap-1.5 rounded-md text-[14px] text-muted hover:text-text"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />{' '}
        {exam.courses?.title}
      </Link>
      {questions.length === 0 ? (
        <EmptyState title="No questions yet" className="mt-8">
          The lectures this set covers don&apos;t have published exercises yet.
          Check back after your teacher publishes them.
        </EmptyState>
      ) : (
        <ExamRunner
          classId={classId}
          examId={exam.id}
          title={exam.title}
          examDate={exam.exam_date}
          lectures={lectures as string[]}
          questions={questions}
          isOwner={exam.courses?.owner_id === user.id}
        />
      )}
    </div>
  );
}
