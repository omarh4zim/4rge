import { handleCode } from '@/lib/code/handler';

export const dynamic = 'force-dynamic';

/** POST /api/code/complete: proxied to the compile service (doc 13 §1). */
export function POST(req: Request) {
  return handleCode('complete', req);
}
