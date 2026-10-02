/**
 * Route gates from doc 11 ("Middleware gates"), as a pure function so they
 * can be unit-tested. The proxy (lib/supabase/middleware.ts) and the (app)
 * layout both use it. RLS and per-route ownership checks remain the real
 * security boundary; this only routes people to the right screen.
 */

export type AccountType = 'student' | 'teacher' | 'self_learner';

export type GateProfile = {
  onboarded_at: string | null;
  account_type: AccountType | null;
  is_admin: boolean;
} | null;

export type GateState = {
  signedIn: boolean;
  emailConfirmed: boolean;
  profile: GateProfile;
};

/** Screens for signed-out users. Signed-in users are sent onward. */
export const AUTH_PATHS = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
];

// /courses is the public catalog only; /courses/[slug] stays gated (doc 11).
const PUBLIC_EXACT = [
  '/',
  '/about',
  '/changelog',
  '/terms',
  '/privacy',
  '/courses',
];
const PUBLIC_PREFIXES = ['/s/', '/u/', '/dev/'];

function matches(path: string, base: string): boolean {
  return path === base || path.startsWith(base + '/');
}

export function isPublicPath(path: string): boolean {
  return (
    PUBLIC_EXACT.includes(path) ||
    PUBLIC_PREFIXES.some((p) => path.startsWith(p))
  );
}

/** API routes and the OAuth callback check auth themselves. */
export function isUngatedPath(path: string): boolean {
  return matches(path, '/api') || matches(path, '/auth/callback');
}

/** True when the gate needs the profile row (saves a DB round-trip otherwise). */
export function needsProfile(path: string): boolean {
  return !isUngatedPath(path) && !isPublicPath(path);
}

/**
 * Returns where to redirect, or null to let the request through.
 * `pathWithSearch` is used for `?next=` so people come back to where they were.
 */
export function decideGate(
  path: string,
  state: GateState,
  pathWithSearch = path
): string | null {
  if (isUngatedPath(path) || isPublicPath(path)) return null;

  const onboarded = Boolean(state.profile?.onboarded_at);
  const home =
    state.profile?.account_type === 'teacher' ? '/teach' : '/dashboard';

  // 1. Auth screens: only for signed-out users.
  if (AUTH_PATHS.includes(path)) {
    if (!state.signedIn) return null;
    if (!state.emailConfirmed) return '/verify';
    return onboarded ? home : '/onboarding';
  }

  // /verify works signed-out too (confirmations on → no session until the code).
  if (path === '/verify') {
    if (!state.signedIn) return null;
    if (!state.emailConfirmed) return null;
    return onboarded ? home : '/onboarding';
  }

  // 2. No session.
  if (!state.signedIn)
    return `/login?next=${encodeURIComponent(pathWithSearch)}`;
  // 3. Email not confirmed.
  if (!state.emailConfirmed) return '/verify';
  // 4. Not onboarded.
  if (!onboarded) return path === '/onboarding' ? null : '/onboarding';
  if (path === '/onboarding') return home;
  // 5. Teach area.
  if (matches(path, '/teach') && state.profile?.account_type !== 'teacher') {
    return '/dashboard';
  }
  // 6. Admin.
  if (matches(path, '/admin') && !state.profile?.is_admin) return '/dashboard';

  return null;
}
