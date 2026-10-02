import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { SettingsClient } from './SettingsClient';
import { AccountSettings } from '@/components/settings/AccountSettings';
import { PublicProfileToggle } from '@/components/settings/PublicProfileToggle';
import { getEnabledProviders } from '@/lib/auth/providers';
import type { AccountType } from '@/lib/auth/gates';

export const metadata: Metadata = {
  title: 'Settings | 4RGE',
};

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/settings');

  const [{ data: profile }, { count: ownedCourses }, enabledProviders] =
    await Promise.all([
      supabase
        .from('profiles')
        .select(
          'display_name, avatar_url, username, username_changed_at, account_type, public_profile'
        )
        .eq('id', user.id)
        .single(),
      supabase
        .from('courses')
        .select('id', { count: 'exact', head: true })
        .eq('owner_id', user.id),
      getEnabledProviders(),
    ]);

  return (
    <SettingsClient
      userId={user.id}
      profile={profile ?? {}}
      visibility={
        <PublicProfileToggle
          userId={user.id}
          username={String(profile?.username ?? '')}
          initial={profile?.public_profile ?? false}
        />
      }
      account={
        <AccountSettings
          email={user.email ?? ''}
          username={String(profile?.username ?? '')}
          usernameChangedAt={profile?.username_changed_at ?? null}
          accountType={(profile?.account_type ?? 'student') as AccountType}
          providers={(user.identities ?? []).map((i) => i.provider)}
          enabledProviders={enabledProviders}
          ownsCourses={(ownedCourses ?? 0) > 0}
        />
      }
    />
  );
}
