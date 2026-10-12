import 'server-only';
import { timingSafeEqual } from 'node:crypto';

/**
 * The private demo: one secret link (/demo/<DEMO_TOKEN>) that signs a
 * visitor into a prepared student or teacher account with one click, for
 * showing the app to a teacher before they have an account. No passwords
 * are kept anywhere: the server opens a session for the account itself
 * (app/actions/demo.ts). With no DEMO_TOKEN set the demo does not exist.
 */
export type DemoRole = 'student' | 'teacher';

export function demoConfig() {
  const token = process.env.DEMO_TOKEN ?? '';
  if (token.length < 16) return null;
  return {
    token,
    guest: process.env.DEMO_GUEST_NAME ?? '',
    accounts: {
      student: process.env.DEMO_STUDENT_EMAIL ?? '',
      teacher: process.env.DEMO_TEACHER_EMAIL ?? '',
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
