import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Trophy, Flame, Zap } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Leaderboard | 4RGE",
  description: "Global rankings and class leaderboards.",
};

const RANK_TITLES = [
  "Seedling", "Sprout", "Widget Apprentice", "Layout Knight",
  "State Wizard", "Navigator", "App Architect", "Flutter Master",
];

function computeRank(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const rankIndex = Math.min(Math.floor((level - 1) / 2), RANK_TITLES.length - 1);
  return { level, rank: RANK_TITLES[rankIndex] };
}

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string }>;
}) {
  const resolvedParams = await searchParams;
  const scope = resolvedParams.scope || "global";
  
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("class_id, classes(name)")
    .eq("user_id", user.id)
    .maybeSingle();

  // @ts-ignore
  const userClassName = enrollment?.classes?.name || "Class";

  let query = supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url, total_xp, streak_count")
    .order("total_xp", { ascending: false })
    .limit(50);

  if (scope === "class" && enrollment?.class_id) {
    const { data: classEnrollments } = await supabase
      .from("enrollments")
      .select("user_id")
      .eq("class_id", enrollment.class_id);
    const memberIds = classEnrollments?.map((e) => e.user_id) || [];
    if (memberIds.length > 0) {
      query = query.in("id", memberIds);
    }
  }

  const { data: profiles } = await query;
  const safeProfiles = profiles || [];

  return (
    <div className="flex flex-col min-h-screen bg-[#0B0D12]">
      <div className="flex items-center justify-between h-14 px-6 border-b-2 border-[#262B38] bg-[#0B0D12] sticky top-0 z-10">
        <h1 className="text-sm font-black uppercase tracking-widest text-[#E8EAF0]">
          Leaderboard
        </h1>
        <div className="flex gap-2">
          {enrollment?.class_id && (
            <Link href="?scope=class">
              <div className={`px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest border-2 transition-colors ${scope === 'class' ? 'border-[#00F0FF] bg-[#00F0FF]/10 text-[#00F0FF]' : 'border-[#262B38] bg-[#12151C] text-[#8A92A6] hover:text-[#E8EAF0]'}`}>
                {userClassName} Only
              </div>
            </Link>
          )}
          <Link href="?scope=global">
            <div className={`px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest border-2 transition-colors ${scope === 'global' ? 'border-[#00F0FF] bg-[#00F0FF]/10 text-[#00F0FF]' : 'border-[#262B38] bg-[#12151C] text-[#8A92A6] hover:text-[#E8EAF0]'}`}>
              Global
            </div>
          </Link>
        </div>
      </div>

      <div className="flex-1 p-6 max-w-4xl mx-auto w-full space-y-6">
        <div className="flex flex-col gap-3">
          {safeProfiles.map((p, index) => {
            const isMe = p.id === user.id;
            const rankPos = index + 1;
            const { level, rank } = computeRank(p.total_xp);
            
            return (
              <div 
                key={p.id} 
                className={`flex items-center justify-between p-4 border-2 transition-transform hover:-translate-y-0.5 ${isMe ? 'border-[#00F0FF] bg-[#00F0FF]/5 shadow-[4px_4px_0_0_#00F0FF]' : 'border-[#262B38] bg-[#12151C]'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-8 h-8 flex items-center justify-center font-mono font-black text-sm border-2 ${rankPos === 1 ? 'border-[#FFC94D] bg-[#FFC94D] text-black shadow-[2px_2px_0_0_#FFFFFF]' : rankPos === 2 ? 'border-[#E8EAF0] bg-[#E8EAF0] text-black' : rankPos === 3 ? 'border-[#FF8A00] bg-[#FF8A00] text-black' : 'border-[#262B38] bg-[#0B0D12] text-[#8A92A6]'}`}>
                    {rankPos}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#E8EAF0] uppercase">{p.display_name || p.username || 'Anonymous'}</span>
                      {isMe && <Badge variant="cyan" size="sm">YOU</Badge>}
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[10px] text-[#8A92A6]">
                      <span>@{p.username || 'unknown'}</span>
                      <span>•</span>
                      <span>Level {level} {rank}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-1.5 font-mono text-xs text-[#FF0055]">
                    <Flame className="w-4 h-4 fill-current" />
                    <span className="font-black">{p.streak_count || 0}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-sm text-[#00FF66]">
                    <Zap className="w-4 h-4 fill-current" />
                    <span className="font-black">{p.total_xp || 0} XP</span>
                  </div>
                </div>
              </div>
            );
          })}

          {safeProfiles.length === 0 && (
            <div className="border-2 border-[#262B38] bg-[#12151C] p-8 text-center font-mono text-xs text-[#8A92A6]">
              No active students found in this scope.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
