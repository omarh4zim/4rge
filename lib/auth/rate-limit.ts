import { headers } from 'next/headers';
import { createAdminClient } from '@/lib/supabase/admin';

/** Doc 07 limits. The join-code limit lives in the DB RPCs instead (doc 06). */
export const LIMITS = {
  login: { max: 5, windowSeconds: 5 * 60 }, // per IP + identifier
  // Per account (resolved email), across all IPs and username/email forms: a
  // backstop against guessing from many addresses. Can slow a targeted user.
  account: { max: 20, windowSeconds: 60 * 60 },
  // Per IP: a whole class signs up from one school network (R3 decision).
  signup: { max: 60, windowSeconds: 60 * 60 },
  verify: { max: 5, windowSeconds: 10 * 60 }, // per email (code checks)
  resend: { max: 5, windowSeconds: 10 * 60 }, // per email (code sends)
  forgot: { max: 3, windowSeconds: 60 * 60 }, // per email (stops mail-bombing one inbox)
  // Compile proxy (docs/01-architecture.md §Runner), per user. These also
  // keep us a polite client of Google's public DartPad backend.
  compile: { max: 30, windowSeconds: 60 },
  reload: { max: 120, windowSeconds: 60 },
  analyze: { max: 120, windowSeconds: 60 },
  format: { max: 120, windowSeconds: 60 },
  complete: { max: 120, windowSeconds: 60 },
  document: { max: 120, windowSeconds: 60 },
  // Shared by compile + reload (each also counts against its own limit above).
  build: { max: 60, windowSeconds: 60 },
  // A Check compiles student code + hidden checks.
  check: { max: 20, windowSeconds: 60 },
  // Tutor: a burst limit; the per-day quota is per class (courses.tutor_daily_limit).
  tutor: { max: 8, windowSeconds: 60 },
  // Plain-English error explanations and "explain it" feedback.
  explain: { max: 30, windowSeconds: 60 * 60 },
  // Teacher AI work (lecture import, regenerate), per teacher.
  aiTeacher: { max: 120, windowSeconds: 60 * 60 },
  // Flags on content, per student.
  flag: { max: 20, windowSeconds: 60 * 60 },
} as const;

export type LimitKind = keyof typeof LIMITS;

/** Client IP as seen by the platform proxy (Vercel sets x-forwarded-for). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || h.get('x-real-ip')?.trim() || 'unknown';
}

/**
 * Consumes one attempt. Returns false when the caller is over the limit.
 * Fails closed: if the check itself errors, the attempt is refused.
 */
export async function consumeRateLimit(
  kind: LimitKind,
  subject: string
): Promise<boolean> {
  const { max, windowSeconds } = LIMITS[kind];
  const { data, error } = await createAdminClient().rpc('check_rate_limit', {
    p_key: `${kind}:${subject.toLowerCase()}`,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error('rate limit check failed:', error.message);
    return false;
  }
  return data === true;
}
