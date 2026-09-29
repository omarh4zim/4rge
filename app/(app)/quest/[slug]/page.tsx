import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { ClientWorkspace } from "./ClientWorkspace";

export default async function QuestPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: quest } = await supabase
    .from("quests")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!quest) {
    notFound();
  }

  // Load user's latest draft or starter code
  const { data: progress } = await supabase
    .from("quest_progress")
    .select("draft_code")
    .eq("user_id", user.id)
    .eq("quest_id", quest.id)
    .single();

  const initialCode = progress?.draft_code || quest.starter_code || "";

  const initialData = {
    questId: quest.id,
    title: quest.title,
    instructions: quest.instructions_md || "",
    code: initialCode,
    starterCode: quest.starter_code || "",
    track: quest.track || 'A',
    xpBounty: quest.xp_bounty || 20,
  };

  return <ClientWorkspace initialData={initialData} />;
}
