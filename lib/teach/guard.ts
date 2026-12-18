import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { requireOnboardedUser } from '@/lib/auth/require-user';

/**
 * Every /teach/[classId] page re-checks ownership (docs/RULES.md #6). Being
 * enrolled in someone else's class (RLS lets you read its row) isn't enough.
 */
export async function requireClassOwner(classId: string) {
  if (!/^[0-9a-f-]{36}$/.test(classId)) notFound();
  const ctx = await requireOnboardedUser();
  if (ctx.profile.account_type !== 'teacher') redirect('/classes');
  const { data: course } = await ctx.supabase
    .from('courses')
    .select(
      'id, title, code_label, term, status, join_code, join_code_enabled, owner_id, tutor_daily_limit, anonymize_questions, created_at'
    )
    .eq('id', classId)
    .maybeSingle();
  if (!course || course.owner_id !== ctx.user.id) notFound();
  return { ...ctx, course };
}
