/**
 * Quest route layout — opts out of AppShell.
 * The quest workspace is full-screen and manages its own header bar.
 * We still need auth protection, but no sidebar chrome.
 */

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function QuestLayout({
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

  // Full-screen, no shell chrome
  return <>{children}</>;
}
