import { Flame, User, BookOpen, Target, Zap, ChevronRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface CourseSidebarProps {
  xp: number;
  streak: number;
  username: string;
  avatarUrl: string;
  completionPercentage: number;
  courseName?: string;
  trackName?: string;
}

export function CourseSidebar({ xp, streak, username, avatarUrl, completionPercentage, courseName, trackName }: CourseSidebarProps) {
  return (
    <div className="w-80 border-r-2 border-zinc-800 bg-zinc-950 flex flex-col h-[calc(100vh-56px)] sticky top-[56px] font-mono z-10 shrink-0">
      {/* Profile Card */}
      <div className="p-6 border-b-2 border-zinc-800 border-dashed">
        <div className="flex items-center gap-4 mb-4">
          <Avatar className="h-14 w-14 rounded-none border-2 border-zinc-700 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <AvatarImage src={avatarUrl} alt={username} />
            <AvatarFallback className="rounded-none bg-zinc-900 text-[#00F0FF] text-xl font-black">
              {username ? username.slice(0, 2).toUpperCase() : "ID"}
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-bold text-white text-lg truncate w-40">@{username || "operator"}</h3>
            <div className="text-[10px] text-zinc-500 uppercase tracking-widest bg-zinc-900 px-2 py-0.5 mt-1 inline-block border border-zinc-800">
              Level 1
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-black border-2 border-zinc-800 p-3 flex flex-col items-center justify-center shadow-[2px_2px_0px_0px_rgba(0,255,102,0.2)]">
            <Zap className="h-5 w-5 text-[#00FF66] mb-1" />
            <span className="text-[#00FF66] font-black text-lg">{xp}</span>
            <span className="text-[10px] text-zinc-500 uppercase tracking-widest">Total XP</span>
          </div>
          <div className="bg-black border-2 border-zinc-800 p-3 flex flex-col items-center justify-center shadow-[2px_2px_0px_0px_rgba(255,0,85,0.2)]">
            <Flame className="h-5 w-5 text-[#FF0055] mb-1" />
            <span className="text-[#FF0055] font-black text-lg">{streak}</span>
            <span className="text-[10px] text-zinc-500 uppercase tracking-widest">Day Streak</span>
          </div>
        </div>
      </div>

      {/* Course Breakdown Selector */}
      <div className="p-6 border-b-2 border-zinc-800 border-dashed bg-black">
        <h4 className="text-[10px] text-zinc-500 uppercase tracking-widest mb-3">Active Operation</h4>
        <button className="w-full text-left bg-zinc-900 border-2 border-[#00F0FF] p-3 shadow-[4px_4px_0px_0px_rgba(0,240,255,1)] transition-transform hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[6px_6px_0px_0px_rgba(0,240,255,1)]">
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-[#00F0FF]" />
            <div>
              <div className="text-[10px] text-zinc-400 uppercase tracking-widest">{courseName || "Self Study"}</div>
              <div className="text-sm font-bold text-white uppercase tracking-tight">{trackName || "Dart Foundations"}</div>
            </div>
          </div>
        </button>
      </div>

      {/* Module Navigation List */}
      <div className="p-6 flex-1 overflow-y-auto">
        <h4 className="text-[10px] text-zinc-500 uppercase tracking-widest mb-4">Module Protocol</h4>
        
        <div className="space-y-4">
          {/* Active Module */}
          <div className="group relative">
            <div className="absolute -inset-2 bg-zinc-900 border border-zinc-800 rounded-sm z-0"></div>
            <div className="relative z-10 flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-3">
                {/* Progress Ring */}
                <div className="relative flex items-center justify-center w-8 h-8">
                  <svg className="w-8 h-8 transform -rotate-90">
                    <circle className="text-zinc-800" strokeWidth="3" stroke="currentColor" fill="transparent" r="12" cx="16" cy="16" />
                    <circle className="text-[#00F0FF]" strokeWidth="3" strokeDasharray="75.39" strokeDashoffset={75.39 - (75.39 * completionPercentage) / 100} strokeLinecap="round" stroke="currentColor" fill="transparent" r="12" cx="16" cy="16" />
                  </svg>
                  <Target className="absolute h-3 w-3 text-[#00F0FF]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#00F0FF] uppercase">Module 1</div>
                  <div className="text-[10px] text-zinc-400 uppercase tracking-wider">Dart Fundamentals</div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#00F0FF]" />
            </div>
          </div>

          {/* Locked Module */}
          <div className="flex items-center justify-between opacity-50 cursor-not-allowed pt-2">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-8 h-8">
                <svg className="w-8 h-8">
                  <circle className="text-zinc-800" strokeWidth="3" stroke="currentColor" fill="transparent" r="12" cx="16" cy="16" />
                </svg>
                <div className="absolute h-2 w-2 bg-zinc-600 rounded-full"></div>
              </div>
              <div>
                <div className="text-xs font-bold text-zinc-500 uppercase">Module 2</div>
                <div className="text-[10px] text-zinc-600 uppercase tracking-wider">Flutter UI Layouts</div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-zinc-700" />
          </div>

          {/* Locked Module */}
          <div className="flex items-center justify-between opacity-50 cursor-not-allowed pt-2">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-8 h-8">
                <svg className="w-8 h-8">
                  <circle className="text-zinc-800" strokeWidth="3" stroke="currentColor" fill="transparent" r="12" cx="16" cy="16" />
                </svg>
                <div className="absolute h-2 w-2 bg-zinc-600 rounded-full"></div>
              </div>
              <div>
                <div className="text-xs font-bold text-zinc-500 uppercase">Module 3</div>
                <div className="text-[10px] text-zinc-600 uppercase tracking-wider">State Management</div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-zinc-700" />
          </div>
        </div>
      </div>
    </div>
  );
}
