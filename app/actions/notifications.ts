'use server';

import { createClient } from '@/lib/supabase/server';

/** Marks all of the caller's notifications read (RLS: own rows, read_at only). */
export async function markNotificationsRead(): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', user.id)
    .is('read_at', null);
  return { ok: !error };
}
