import { errorResponse, fail, json, sessionUser } from '@/lib/api';
import { extractLecture } from '@/lib/teach/import';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

/** Step 1 of a lecture import: the PDF's text, slide by slide (no AI). */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const s = await sessionUser();
  if (!s || s.profile.account_type !== 'teacher')
    return fail(401, 'unauthorized', 'Sign in as a teacher.');
  const { id } = await params;
  try {
    return json(await extractLecture(s.supabase, id));
  } catch (e) {
    return errorResponse(e);
  }
}
