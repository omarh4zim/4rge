import type { Metadata } from 'next';
import { ClassSettings } from '@/components/teach/ClassSettings';
import { requireClassOwner } from '@/lib/teach/guard';

export const metadata: Metadata = { title: 'Class settings' };
export const dynamic = 'force-dynamic';

export default async function ClassSettingsPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const { course } = await requireClassOwner(classId);
  return (
    <ClassSettings
      course={{
        id: course.id,
        title: course.title,
        codeLabel: course.code_label ?? '',
        term: course.term ?? '',
        joinCode: course.join_code ?? '',
        joinCodeEnabled: course.join_code_enabled,
        tutorDailyLimit: course.tutor_daily_limit,
        anonymizeQuestions: course.anonymize_questions,
        archived: course.status === 'archived',
      }}
    />
  );
}
