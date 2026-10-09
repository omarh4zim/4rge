import type { Metadata } from 'next';
import { ExamEditor } from '@/components/teach/ExamEditor';
import { requireClassOwner } from '@/lib/teach/guard';

export const metadata: Metadata = { title: 'Exam prep' };
export const dynamic = 'force-dynamic';

export default async function ExamsPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const { supabase } = await requireClassOwner(classId);
  const [{ data: exams }, { data: lectures }, { data: attempts }] =
    await Promise.all([
      supabase
        .from('exams')
        .select('id, title, exam_date, lecture_ids, question_count, status')
        .eq('course_id', classId)
        .order('exam_date'),
      supabase
        .from('lectures')
        .select('id, label, title, position, status')
        .eq('course_id', classId)
        .order('position'),
      supabase
        .from('exam_attempts')
        .select('exam_id, total, correct')
        .eq('course_id', classId),
    ]);
  const stats = new Map<string, { runs: number; avg: number }>();
  for (const a of attempts ?? []) {
    const s = stats.get(a.exam_id) ?? { runs: 0, avg: 0 };
    s.avg =
      (s.avg * s.runs + (a.total ? a.correct / a.total : 0)) / (s.runs + 1);
    s.runs++;
    stats.set(a.exam_id, s);
  }
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-[34px]">Exam prep</h2>
        <p className="mt-1 max-w-2xl text-[15.5px] text-muted">
          Before an exam, give students a practice set drawn from the lectures
          it covers. They answer without hints, then see which topics to
          revisit. You see how the class does, not individual grades.
        </p>
      </div>
      <ExamEditor
        classId={classId}
        lectures={(lectures ?? []).map((l) => ({
          id: l.id,
          label: l.label ?? `Lecture ${l.position}`,
          title: l.title,
          published: l.status === 'published',
        }))}
        exams={(exams ?? []).map((e) => ({
          id: e.id,
          title: e.title,
          examDate: e.exam_date,
          lectureIds: e.lecture_ids,
          questionCount: e.question_count,
          published: e.status === 'published',
          runs: stats.get(e.id)?.runs ?? 0,
          average: stats.get(e.id)?.avg ?? null,
        }))}
      />
    </div>
  );
}
