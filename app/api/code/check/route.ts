import { handleCheck } from '@/lib/code/check';

export const dynamic = 'force-dynamic';

/** POST /api/code/check: student code + hidden checks, compiled server-side. */
export function POST(req: Request) {
  return handleCheck(req);
}
