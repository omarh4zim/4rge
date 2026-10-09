import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { OnboardingWizard } from '@/components/auth/OnboardingWizard';
import { usernameFromSource } from '@/lib/auth/username';

export const metadata: Metadata = { title: 'Set up your profile' };
export const dynamic = 'force-dynamic';

/** Onboarding (doc 11): shared by email and OAuth sign-ups. */
export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/onboarding');
  if (!user.email_confirmed_at) redirect('/verify');

  const { data: profile } = await supabase
    .from('profiles')
    .select('username, display_name, avatar_url, onboarded_at')
    .eq('id', user.id)
    .maybeSingle();
  if (profile?.onboarded_at) redirect('/classes');

  // Pre-fill: an OAuth handle, then the email's local part.
  const meta = user.user_metadata ?? {};
  const suggestion =
    profile?.username ??
    usernameFromSource(meta.user_name) ??
    usernameFromSource(meta.preferred_username) ??
    usernameFromSource(user.email) ??
    '';

  return (
    <OnboardingWizard
      initialUsername={suggestion}
      initialDisplayName={
        profile?.display_name ?? meta.full_name ?? meta.name ?? ''
      }
      oauthAvatarUrl={profile?.avatar_url ?? meta.avatar_url ?? null}
      intendedRole={meta.intended_role === 'teacher' ? 'teacher' : 'student'}
    />
  );
}
