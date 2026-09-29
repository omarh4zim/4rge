/**
 * Authenticated App Layout
 * All routes under (app)/ are wrapped in the AppShell.
 * Profile data is fetched server-side here once, passed to AppShell.
 * If not authenticated, redirect to /login.
 */

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/AppShell";

export const dynamic = 'force-dynamic';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, avatar_url, total_xp, streak_count, role")
    .eq("id", user.id)
    .single();

  return (
    <AppShell
      xp={profile?.total_xp ?? 0}
      streak={profile?.streak_count ?? 0}
      username={profile?.username ?? ""}
      avatarUrl={profile?.avatar_url ?? ""}
      role={profile?.role ?? "student"}
    >
      {children}
    </AppShell>
  );
}
