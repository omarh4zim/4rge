/**
 * Server-side re-check of the doc 11 gates (session → confirmed email →
 * onboarded) for layouts, so nothing renders for an incomplete account even
 * if the proxy is bypassed or misconfigured.
 */
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function requireOnboardedUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');
  if (!user.email_confirmed_at) redirect('/verify');

  const { data: profile } = await supabase
    .from('profiles')
    .select(
      'username, avatar_url, total_xp, current_streak, account_type, onboarded_at'
    )
    .eq('id', user.id)
    .maybeSingle();

  if (!profile?.onboarded_at || !profile.username) redirect('/onboarding');

  return {
    supabase,
    user,
    profile: { ...profile, username: profile.username },
  };
}
