import 'server-only';
import { timingSafeEqual } from 'node:crypto';

/**
 * The private demo: one secret link (/demo/<DEMO_TOKEN>) that signs a
 * visitor into a prepared student or teacher account with one click, for
 * showing the app to a teacher before they have an account. Everything,
 * including the greeting name, comes from server-only env vars; with no
 * DEMO_TOKEN set the demo does not exist.
 */
export type DemoRole = 'student' | 'teacher';

export function demoConfig() {
  const token = process.env.DEMO_TOKEN ?? '';
  if (token.length < 16) return null;
  return {
    token,
    guest: process.env.DEMO_GUEST_NAME ?? '',
    accounts: {
      student: {
        email: process.env.DEMO_STUDENT_EMAIL ?? '',
        password: process.env.DEMO_STUDENT_PASSWORD ?? '',
      },
      teacher: {
        email: process.env.DEMO_TEACHER_EMAIL ?? '',
        password: process.env.DEMO_TEACHER_PASSWORD ?? '',
      },
    },
  };
}

/** Constant-time check of a token from the URL. */
export function isDemoToken(candidate: string): boolean {
  const config = demoConfig();
  if (!config) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(config.token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Cookie the guided tips read; set when someone enters through the demo. */
export const DEMO_TIPS_COOKIE = '4rge_demo_tips';
/** httpOnly cookie holding the demo token, so the visitor can switch sides. */
export const DEMO_KEY_COOKIE = '4rge_demo_key';
