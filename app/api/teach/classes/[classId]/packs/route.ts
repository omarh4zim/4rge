import { errorResponse, fail, json, readJson, sessionUser } from '@/lib/api';
import {
  importLecturePack,
  LecturePackSchema,
  packProblems,
} from '@/lib/teach/pack';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const MAX_BYTES = 5_000_000;

/**
 * POST: import one lecture pack (lib/teach/pack.ts) into a class the caller
 * owns. Lands as a draft lecture for review, verify and publish.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ classId: string }> }
) {
  const s = await sessionUser();
  if (!s || s.profile.account_type !== 'teacher')
    return fail(401, 'unauthorized', 'Sign in as a teacher.');
  const { classId } = await params;
  const { data: course } = await s.supabase
    .from('courses')
    .select('owner_id')
    .eq('id', classId)
    .maybeSingle();
  if (!course || course.owner_id !== s.user.id)
    return fail(404, 'not_found', 'Class not found.');
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES)
    return fail(413, 'too_large', 'That pack is too big (5 MB at most).');

  const parsed = LecturePackSchema.safeParse(await readJson(req));
  if (!parsed.success)
    return fail(
      400,
      'invalid_pack',
      `That file isn't a 4RGE lecture pack:\n${packProblems(parsed.error)}`
    );
  try {
    return json(await importLecturePack(s.supabase, classId, parsed.data));
  } catch (e) {
    return errorResponse(e);
  }
}
