import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/types';

type Table = keyof Database['public']['Tables'];

export const dynamic = 'force-dynamic';

/**
 * "Export my data" (docs 07, 11): everything the user owns, as JSON. Uses
 * the user's own client, so RLS limits every query to their rows.
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  // Untyped column filter: each table names its owner column differently.
  const own = (table: Table, column = 'user_id') =>
    supabase
      .from(table)
      .select('*')
      .eq(column as never, user.id as never);

  const [
    profile,
    enrollments,
    itemProgress,
    submissions,
    xpEvents,
    achievements,
    snippets,
    notifications,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    own('enrollments'),
    own('item_progress'),
    own('submissions'),
    own('xp_events'),
    own('user_achievements'),
    own('snippets', 'owner_id'),
    own('notifications'),
  ]);

  const body = {
    exported_at: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email,
      created_at: user.created_at,
      sign_in_methods: (user.identities ?? []).map((i) => i.provider),
    },
    profile: profile.data,
    enrollments: enrollments.data ?? [],
    item_progress: itemProgress.data ?? [],
    submissions: submissions.data ?? [],
    xp_events: xpEvents.data ?? [],
    achievements: achievements.data ?? [],
    snippets: snippets.data ?? [],
    notifications: notifications.data ?? [],
  };

  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="4rge-export-${new Date().toISOString().slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
