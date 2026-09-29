import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Zap, Flame } from "lucide-react";
import { UserDropdown } from "./UserDropdown";
import { createClient } from "@/lib/supabase/server";

export async function Navbar() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  
  let xp = 0;
  let streak = 0;
  let username = "";
  let avatarUrl = "";

  if (session?.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("total_xp, streak_count, username, avatar_url")
      .eq("id", session.user.id)
      .single();
      
    if (profile) {
      xp = profile.total_xp || 0;
      streak = profile.streak_count || 0;
      username = profile.username || "";
      avatarUrl = profile.avatar_url || "";
    }
  }

  return (
    <header className="flex h-14 items-center justify-between border-b-2 border-zinc-800 bg-black px-4 md:px-6 relative z-40">
      <div className="flex items-center gap-2 md:gap-4 shrink-0">
        {/* Neo-Brutalist Brand Logo */}
        <div className="flex h-8 w-8 items-center justify-center bg-[#00F0FF] font-black text-black shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] shrink-0 border-2 border-transparent font-mono">
          4R
        </div>
        
        <Breadcrumb className="truncate">
          <BreadcrumbList className="flex-nowrap">
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink href="/courses" className="text-zinc-500 hover:text-[#00F0FF] font-mono uppercase tracking-widest text-xs transition-colors">Courses</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block text-zinc-700" />
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink href="/course" className="text-zinc-500 hover:text-[#00F0FF] font-mono uppercase tracking-widest text-xs transition-colors">Flutter 101</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block text-zinc-700" />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-bold text-white font-mono uppercase tracking-widest text-xs truncate max-w-[120px] md:max-w-none inline-block align-bottom">Current Quest</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex items-center gap-4 md:gap-6">
        {session ? (
          <>
            <div className="flex items-center gap-4 text-sm font-bold font-mono uppercase tracking-widest">
              {/* XP Pill */}
              <div className="flex items-center gap-1.5 text-[#00FF66] border border-zinc-800 bg-zinc-950 px-2 py-1 shadow-[2px_2px_0px_0px_rgba(0,255,102,0.2)]">
                <Zap className="h-4 w-4 fill-current" />
                <span>{xp.toLocaleString()} XP</span>
              </div>

              {/* Streak Indicator */}
              <div className="flex items-center gap-1.5 text-[#FF0055] border border-zinc-800 bg-zinc-950 px-2 py-1 shadow-[2px_2px_0px_0px_rgba(255,0,85,0.2)]">
                <Flame className="h-4 w-4 fill-current" />
                <span>{streak} DAYS</span>
              </div>
            </div>

            {/* User Dropdown */}
            <UserDropdown avatarUrl={avatarUrl} handle={username} />
          </>
        ) : (
          <div className="flex items-center gap-4 text-xs font-bold font-mono tracking-widest uppercase">
            <a href="/login" className="text-[#00F0FF] hover:text-white transition-colors">Authenticate</a>
          </div>
        )}
      </div>
    </header>
  );
}
