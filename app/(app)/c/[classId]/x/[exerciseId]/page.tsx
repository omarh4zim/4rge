import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  Workspace,
  type WorkspaceExercise,
} from '@/components/student/practice/Workspace';
import { ErrorState } from '@/components/ui/states';
import { requireOnboardedUser } from '@/lib/auth/require-user';
import { exerciseView } from '@/lib/student/queries';
import { questionsToday } from '@/lib/tutor/context';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ exerciseId: string }>;
}): Promise<Metadata> {
  const { exerciseId } = await params;
  const { supabase } = await requireOnboardedUser();
  const { data } = await supabase
    .from('exercises')
    .select('title')
    .eq('id', exerciseId)
    .maybeSingle();
  return { title: data?.title ?? 'Practice' };
}

export default async function ExercisePage({
  params,
}: {
  params: Promise<{ classId: string; exerciseId: string }>;
}) {
  const { classId, exerciseId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(classId) || !/^[0-9a-f-]{36}$/.test(exerciseId))
    notFound();
  const { supabase, user } = await requireOnboardedUser();
  const data = await exerciseView(supabase, classId, exerciseId, user.id);
  if ('notFound' in data) notFound();
  if ('error' in data)
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12">
        <ErrorState>
          This exercise didn&apos;t load. Refresh the page to try again.
        </ErrorState>
      </div>
    );
  const x = data.exercise;
  const exercise: WorkspaceExercise = {
    id: x.id,
    kind: x.kind,
    title: x.title,
    prompt: x.prompt,
    starter_code: x.starter_code,
    runtime: x.runtime,
    stdin: x.stdin,
    difficulty: x.difficulty,
    origin: x.origin,
  };
  return (
    <Workspace
      classId={classId}
      exercise={exercise}
      topic={{ id: data.topic.id, title: data.topic.title }}
      lectureLabel={data.lectureLabel}
      initiallyPassed={data.passed}
      initialFailures={data.failures}
      next={data.next ? { id: data.next.id, title: data.next.title } : null}
      questionsLeft={
        data.course.owner_id === user.id
          ? null
          : Math.max(
              0,
              data.course.tutor_daily_limit -
                (await questionsToday(user.id, classId))
            )
      }
      isOwner={data.course.owner_id === user.id}
    />
  );
}
