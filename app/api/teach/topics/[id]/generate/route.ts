import { errorResponse, fail, json, limited, sessionUser } from '@/lib/api';
import { aiEnabled } from '@/lib/ai';
import { generateTopic } from '@/lib/teach/import';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** Step 3 of a lecture import (and "Regenerate"): one topic's page. */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const s = await sessionUser();
  if (!s || s.profile.account_type !== 'teacher')
    return fail(401, 'unauthorized', 'Sign in as a teacher.');
  if (!aiEnabled())
    return fail(503, 'ai', 'AI is not set up on this server yet.');
  if (await limited('aiTeacher', s.user.id))
    return fail(429, 'rate_limited', 'Too many AI requests this hour.');
  const { id } = await params;
  try {
    return json(await generateTopic(s.supabase, id));
  } catch (e) {
    return errorResponse(e);
  }
}
