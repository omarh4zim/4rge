import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { calculateCompletionPercentage } from "@/lib/progression";
import { QuestMap } from "@/components/courses/QuestMap";

export const metadata: Metadata = {
  title: "Curriculum Path | 4RGE",
  description: "View your progress and next quests on 4RGE.",
};

export default async function CourseMapPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const userId = user!.id;

  const { data: course } = await supabase
    .from("classes")
    .select("id, name")
    .eq("id", params.id)
    .single();

  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("class_id, track_name")
    .eq("user_id", userId)
    .eq("class_id", params.id)
    .maybeSingle();

  if (!enrollment) redirect("/courses");

  // Fetch quests
  const { data: quests } = await supabase
    .from("quests")
    .select("*")
    .order("order_in_module", { ascending: true });

  // Fetch user progress
  const { data: progress } = await supabase
    .from("quest_progress")
    .select("quest_id, status")
    .eq("user_id", userId)
    .eq("status", "completed");

  const completedQuestIds = new Set(progress?.map((p) => p.quest_id) ?? []);
  const safeQuests = quests ?? [];
  const completedQuestSlugs = new Set(
    safeQuests.filter((q) => completedQuestIds.has(q.id)).map((q) => q.slug)
  );

  const totalQuests = safeQuests.length;
  const completedCount = completedQuestIds.size;
  const completionPercentage = calculateCompletionPercentage(
    totalQuests,
    completedCount
  );

  const className = course?.name || "Self Study";
  const trackName = enrollment?.track_name || "Dart Foundations";

  return (
    <div className="flex flex-col min-h-screen bg-[#0B0D12]">
      {/* Page Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between h-14 px-6 border-b-2 border-[#262B38] bg-[#0B0D12]">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-widest text-[#8A92A6]">
            {className}
          </p>
          <h1 className="text-sm font-black uppercase tracking-tight text-[#E8EAF0]">
            {trackName}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 border-2 border-[#262B38] bg-[#12151C]">
            <div className="h-1.5 w-20 bg-[#262B38] relative overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-[#00FF66] transition-all duration-500"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
            <span className="font-mono text-[10px] font-bold text-[#00FF66] tracking-widest">
              {completionPercentage}%
            </span>
          </div>
        </div>
      </div>

      {/* Quest Map Canvas */}
      <div className="flex-1 relative overflow-hidden bg-[#0B0D12] bg-dot-grid">
        <div className="h-full overflow-y-auto">
          <QuestMap quests={safeQuests} completedQuestSlugs={completedQuestSlugs} />
        </div>
      </div>
    </div>
  );
}
