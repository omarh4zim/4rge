/**
 * Username rules (doc 11). The DB enforces the same rules (profiles check
 * constraint + guard_profile_update trigger); this mirror only gives inline
 * errors and suggestions. Keep RESERVED_USERNAMES in sync with
 * private.is_reserved_username() in supabase/migrations/*_r2_auth.sql.
 */

export const USERNAME_RE = /^[a-z][a-z0-9_]{2,19}$/;

export const RESERVED_USERNAMES: ReadonlySet<string> = new Set([
  'about',
  'account',
  'admin',
  'administrator',
  'api',
  'app',
  'auth',
  'billing',
  'callback',
  'changelog',
  'course',
  'courses',
  'dashboard',
  'dev',
  'faculty',
  'forge',
  'help',
  'leaderboard',
  'live',
  'login',
  'logout',
  'mail',
  'me',
  'moderator',
  'null',
  'official',
  'onboarding',
  'privacy',
  'profile',
  'quest',
  'quests',
  'reset',
  'root',
  'sandbox',
  'security',
  'settings',
  'signup',
  'staff',
  'student',
  'support',
  'system',
  'teach',
  'teacher',
  'terms',
  'undefined',
  'verify',
  'www',
]);

/** Human-readable problem with a username, or null if it's valid. */
export function usernameProblem(name: string): string | null {
  if (name.length < 3) return 'At least 3 characters.';
  if (name.length > 20) return 'At most 20 characters.';
  if (!/^[a-z]/.test(name)) return 'Start with a lowercase letter.';
  if (!USERNAME_RE.test(name)) return 'Only lowercase letters, digits and _.';
  if (RESERVED_USERNAMES.has(name)) return 'That name is reserved.';
  return null;
}

/**
 * Turns an OAuth handle or an email's local part into a valid username
 * candidate ("Jane.Doe-99" → "jane_doe_99"). Returns null if nothing usable.
 */
export function usernameFromSource(
  source: string | null | undefined
): string | null {
  if (!source) return null;
  let s = source
    .split('@')[0]
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '');
  s = s
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[^a-z]+/, '')
    .replace(/_$/, '');
  s = s.slice(0, 20).replace(/_$/, '');
  if (s.length === 0) return null;
  if (s.length < 3) s = (s + '_dev').slice(0, 20);
  return RESERVED_USERNAMES.has(s) ? `${s.slice(0, 16)}_dev` : s;
}

/** Up to `count` alternatives for a taken name, e.g. jane → jane_42, jane7, jane_dev. */
export function usernameSuggestions(
  base: string,
  count = 3,
  rand: () => number = Math.random
): string[] {
  const stem = base.slice(0, 16).replace(/_$/, '');
  const out = new Set<string>();
  for (let i = 0; out.size < count && i < 20; i++) {
    const n = Math.floor(rand() * 900) + 10;
    const candidate = i % 2 === 0 ? `${stem}_${n}` : `${stem}${n}`;
    if (usernameProblem(candidate) === null) out.add(candidate);
  }
  return [...out];
}
