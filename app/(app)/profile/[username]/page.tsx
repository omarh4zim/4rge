import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Zap, Flame, Trophy, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const RANK_TITLES = [
  "Seedling", "Sprout", "Widget Apprentice", "Layout Knight",
  "State Wizard", "Navigator", "App Architect", "Flutter Master",
];

function computeRank(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const rankIndex = Math.min(Math.floor((level - 1) / 2), RANK_TITLES.length - 1);
  const nextLevelXp = 50 * Math.pow(level, 2);
  const currentLevelBaseXp = 50 * Math.pow(level - 1, 2);
  
  const progressToNext = ((xp - currentLevelBaseXp) / (nextLevelXp - currentLevelBaseXp)) * 100;

  return { level, rank: RANK_TITLES[rankIndex], nextLevelXp, progressToNext: Math.max(0, Math.min(100, progressToNext)) };
}

const ALL_BADGES = [
  { id: "first_blood", icon: "🩸", title: "First Line of Dart", desc: "Complete the very first quest." },
  { id: "streak_7", icon: "🔥", title: "7-Day Streak", desc: "Maintain a coding streak for a week." },
  { id: "widget_crafter", icon: "🛠️", title: "Widget Crafter", desc: "Complete Track B's UI quests." },
  { id: "night_owl", icon: "🦉", title: "Night Owl", desc: "Submit a quest after midnight." },
  { id: "speed_demon", icon: "⚡", title: "Speed Demon", desc: "Solve a quest in under 2 minutes." },
  { id: "perfectionist", icon: "🎯", title: "Perfectionist", desc: "Complete a module with 0 failed runs." }
];

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const resolvedParams = await params;
  return {
    title: `${resolvedParams.username}'s Profile | 4RGE`,
  };
}

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const resolvedParams = await params;
  const { username } = resolvedParams;
  const supabase = await createClient();
  
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(username);
  
  let query = supabase.from("profiles").select("*");
  if (isUuid) {
    query = query.or(`username.eq.${username},id.eq.${username}`);
  } else {
    query = query.eq("username", username);
  }

  const { data: profile } = await query.single();

  if (!profile) {
    notFound();
  }

  // Fetch some real activity if possible, otherwise we generate a heatmap grid
  const { data: progress } = await supabase
    .from("quest_progress")
    .select("completed_at")
    .eq("user_id", profile.id)
    .not("completed_at", "is", null);

  // Generate heatmap data (last 90 days)
  const heatmapData = new Map<string, number>();
  if (progress) {
    progress.forEach(p => {
      const dateStr = new Date(p.completed_at).toISOString().split('T')[0];
      heatmapData.set(dateStr, (heatmapData.get(dateStr) || 0) + 1);
    });
  }

  const days = [];
  const today = new Date();
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const count = heatmapData.get(dateStr) || 0;
    days.push({ date: dateStr, count });
  }

  // Determine badges (mocking ownership based on xp / streak)
  const ownedBadgeIds = new Set<string>();
  if (profile.total_xp > 0) ownedBadgeIds.add("first_blood");
  if (profile.streak_count >= 7) ownedBadgeIds.add("streak_7");
  if (profile.total_xp > 500) ownedBadgeIds.add("widget_crafter");
  if (profile.total_xp > 1000) ownedBadgeIds.add("perfectionist");

  const { level, rank, nextLevelXp, progressToNext } = computeRank(profile.total_xp);

  return (
    <div className="flex flex-col min-h-screen bg-[#0B0D12]">
      <div className="flex items-center h-14 px-6 border-b-2 border-[#262B38] bg-[#0B0D12] sticky top-0 z-10">
        <h1 className="text-sm font-black uppercase tracking-widest text-[#E8EAF0]">
          Profile Showcase
        </h1>
      </div>

      <div className="flex-1 p-6 max-w-4xl mx-auto w-full space-y-8">
        
        {/* Header section */}
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <div className="w-32 h-32 bg-zinc-800 border-4 border-[#262B38] shrink-0 overflow-hidden shadow-[8px_8px_0_0_#262B38]">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-[#12151C] flex items-center justify-center font-bold text-4xl text-[#8A92A6]">
                {(profile.display_name || profile.username || '?')[0].toUpperCase()}
              </div>
            )}
          </div>
          
          <div className="flex-1 w-full">
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h2 className="font-black text-3xl uppercase tracking-tight text-[#E8EAF0]">
                {profile.display_name || profile.username || 'Anonymous'}
              </h2>
              <Badge variant="cyan" size="md">Lv {level} · {rank}</Badge>
            </div>
            <p className="font-mono text-sm text-[#8A92A6] uppercase tracking-widest mb-6">
              @{profile.username || `user-${profile.id.substring(0, 5)}`}
            </p>
            
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2 px-4 py-2 border-2 border-[#00FF66] bg-[#00FF66]/5 [box-shadow:4px_4px_0_0_rgba(0,255,102,1)]">
                <Zap className="w-5 h-5 text-[#00FF66] fill-current" />
                <span className="font-mono font-black text-xl text-[#00FF66]">{profile.total_xp.toLocaleString()} XP</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 border-2 border-[#FF0055] bg-[#FF0055]/5 [box-shadow:4px_4px_0_0_rgba(255,0,85,1)]">
                <Flame className="w-5 h-5 text-[#FF0055] fill-current" />
                <span className="font-mono font-black text-xl text-[#FF0055]">{profile.streak_count} Day Streak</span>
              </div>
            </div>
          </div>
        </div>

        {/* XP Progress */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
              Progress to Level {level + 1}
            </span>
            <span className="font-mono text-[10px] font-bold text-[#FFC94D]">
              {profile.total_xp} / {nextLevelXp} XP
            </span>
          </div>
          <div className="h-4 border-2 border-[#262B38] bg-[#12151C] relative overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-[#FFC94D] transition-all duration-700"
              style={{ width: `${progressToNext}%` }}
            />
          </div>
        </section>

        {/* Activity Grid Heatmap */}
        <section>
          <h3 className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3 flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5" /> Activity Grid
          </h3>
          <div className="border-2 border-[#262B38] bg-[#12151C] p-6 shadow-[4px_4px_0_0_#262B38] overflow-x-auto">
            <div className="grid grid-flow-col gap-1.5" style={{ gridTemplateRows: 'repeat(7, 1fr)' }}>
              {days.map((d, i) => {
                let bgClass = "bg-[#262B38]";
                if (d.count === 1) bgClass = "bg-[#00F0FF]/30";
                else if (d.count === 2) bgClass = "bg-[#00F0FF]/60";
                else if (d.count > 2) bgClass = "bg-[#00F0FF]";
                
                return (
                  <div 
                    key={i} 
                    className={`w-3.5 h-3.5 rounded-sm ${bgClass}`}
                    title={`${d.date}: ${d.count} quests`}
                  />
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-end gap-2 text-[10px] font-mono text-[#8A92A6]">
              <span>Less</span>
              <div className="w-3 h-3 bg-[#262B38] rounded-sm" />
              <div className="w-3 h-3 bg-[#00F0FF]/30 rounded-sm" />
              <div className="w-3 h-3 bg-[#00F0FF]/60 rounded-sm" />
              <div className="w-3 h-3 bg-[#00F0FF] rounded-sm" />
              <span>More</span>
            </div>
          </div>
        </section>

        {/* Badges Showcase */}
        <section>
          <h3 className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3 flex items-center gap-2">
            <Trophy className="w-3.5 h-3.5" /> Achievements Showcase
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {ALL_BADGES.map(badge => {
              const owned = ownedBadgeIds.has(badge.id);
              return (
                <div 
                  key={badge.id}
                  className={`flex items-start gap-3 p-4 border-2 transition-all ${owned ? 'border-[#FFC94D] bg-[#FFC94D]/5 [box-shadow:4px_4px_0_0_rgba(255,201,77,1)]' : 'border-[#262B38] bg-[#12151C] opacity-50 grayscale'}`}
                >
                  <div className={`text-3xl ${!owned && 'opacity-30'}`}>{badge.icon}</div>
                  <div>
                    <h4 className={`font-black text-sm uppercase tracking-tight ${owned ? 'text-[#FFC94D]' : 'text-[#8A92A6]'}`}>
                      {badge.title}
                    </h4>
                    <p className="text-[10px] text-[#8A92A6] mt-1 leading-tight font-mono">
                      {badge.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

      </div>
    </div>
  );
}
