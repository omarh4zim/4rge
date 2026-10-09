import { fail, sessionUser } from '@/lib/api';
import { gridCsv, studentGrid } from '@/lib/teach/students';

export const dynamic = 'force-dynamic';

/** GET: the students × topics progress as CSV (owner only; practice levels, not grades). */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ classId: string }> }
) {
  const s = await sessionUser();
  if (!s || s.profile.account_type !== 'teacher')
    return fail(401, 'unauthorized', 'Sign in as a teacher.');
  const { classId } = await params;
  const { data: course } = await s.supabase
    .from('courses')
    .select('title, owner_id')
    .eq('id', classId)
    .maybeSingle();
  if (!course || course.owner_id !== s.user.id)
    return fail(404, 'not_found', 'Class not found.');
  const grid = await studentGrid(s.supabase, classId);
  const name = course.title.replace(/[^\w-]+/g, '_').slice(0, 60) || 'class';
  return new Response(gridCsv(grid), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}-progress.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
