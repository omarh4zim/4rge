import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';

export function decodeUsername(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

/**
 * The profile behind /u/[username], or null when it must 404: bad name, no such
 * user, or a private profile viewed by someone else (doc 04 opt-in). Cached per
 * request so the layout (which makes the 404 a real HTTP 404, ahead of
 * loading.tsx) and the page share one lookup.
 */
export const loadPublicProfile = cache(async (raw: string) => {
  const username = decodeUsername(raw)?.toLowerCase() ?? '';
  if (!/^[a-z][a-z0-9_]{2,19}$/.test(username)) return null;
  const supabase = await createClient();
  const [{ data: profile }, { data: auth }] = await Promise.all([
    supabase
      .from('public_profiles')
      .select(
        'id, username, display_name, avatar_url, total_xp, current_streak, public_profile'
      )
      .eq('username', username)
      .maybeSingle(),
    supabase.auth.getUser(),
  ]);
  if (!profile?.username) return null;
  // The view also shows classmates and teachers to each other; the page
  // itself is only for opted-in profiles (and yourself).
  const isMe = !!auth.user && auth.user.id === profile.id;
  if (!profile.public_profile && !isMe) return null;
  return {
    supabase,
    username,
    isMe,
    profile: { ...profile, username: profile.username },
  };
});
