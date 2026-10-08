import { z } from 'zod';
import {
  errorResponse,
  fail,
  json,
  limited,
  readJson,
  sessionUser,
} from '@/lib/api';
import { aiEnabled } from '@/lib/ai';
import { outlineLecture } from '@/lib/teach/import';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const body = z.object({ fileName: z.string().max(200).default('') });

/** Step 2 of a lecture import: split it into topics (AI). */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const s = await sessionUser();
  if (!s || s.profile.account_type !== 'teacher')
    return fail(401, 'unauthorized', 'Sign in as a teacher.');
  if (!aiEnabled())
    return fail(503, 'ai', 'AI is not set up on this server yet.');
  if (await limited('aiTeacher', s.user.id))
    return fail(429, 'rate_limited', 'Too many AI requests this hour.');
  const parsed = body.safeParse((await readJson(req)) ?? {});
  if (!parsed.success) return fail(400, 'bad_request', 'Invalid request');
  const { id } = await params;
  try {
    return json(await outlineLecture(s.supabase, id, parsed.data.fileName));
  } catch (e) {
    return errorResponse(e);
  }
}
