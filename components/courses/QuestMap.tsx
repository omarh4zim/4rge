"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Lock, Play } from "lucide-react";
import { Database } from "@/types/supabase";

type Quest = Database['public']['Tables']['quests']['Row'];

interface QuestMapProps {
  quests: Quest[];
  completedQuestSlugs: Set<string>;
}

export function QuestMap({ quests, completedQuestSlugs }: QuestMapProps) {
  // Sort quests by order
  const sortedQuests = [...quests].sort((a, b) => a.order_in_module - b.order_in_module);

  return (
    <div className="relative flex-1 w-full max-w-4xl mx-auto py-16 px-4 font-mono">
      {/* SVG Path Background */}
      <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[4px] bg-zinc-800 z-0 hidden md:block"></div>
      
      <div className="space-y-24 relative z-10">
        {sortedQuests.map((quest, index) => {
          const isCompleted = completedQuestSlugs.has(quest.slug);
          
          // A quest is active (available) if it's the first quest OR the previous quest is completed
          const isFirst = index === 0;
          const previousQuestCompleted = isFirst || completedQuestSlugs.has(sortedQuests[index - 1].slug);
          const isActive = previousQuestCompleted && !isCompleted;
          const isLocked = !isCompleted && !isActive;

          // Determine alignment
          const isLeft = index % 2 === 0;

          // Node styling
          let nodeStyle = "";
          let icon = null;
          let ringEffect = null;

          if (isCompleted) {
            nodeStyle = "bg-[#00FF66] border-[#00FF66] text-black shadow-[0_0_15px_rgba(0,255,102,0.6)] hover:shadow-[0_0_25px_rgba(0,255,102,0.8)]";
            icon = <Check className="w-8 h-8 font-black stroke-[3]" />;
          } else if (isActive) {
            nodeStyle = "bg-[#00F0FF] border-[#00F0FF] text-black shadow-[0_0_20px_rgba(0,240,255,0.8)] scale-125 z-20 hover:scale-150 transition-transform";
            icon = <Play className="w-8 h-8 ml-1 font-black fill-black" />;
            ringEffect = (
              <span className="absolute -inset-3 rounded-full border border-[#00F0FF] animate-ping opacity-75"></span>
            );
          } else {
            nodeStyle = "bg-zinc-900 border-zinc-700 text-zinc-600 border-dashed hover:border-zinc-500 hover:text-zinc-400";
            icon = <Lock className="w-6 h-6" />;
          }

          const NodeElement = isLocked ? "div" : Link;

          return (
            <div key={quest.slug} className={`flex flex-col md:flex-row items-center w-full ${isLeft ? 'md:justify-start' : 'md:justify-end'} relative group`}>
              
              {/* Desktop Connecting SVG Line from node to center */}
              <div className={`hidden md:block absolute top-1/2 -translate-y-1/2 h-[4px] bg-zinc-800 z-0 w-[calc(50%-3.5rem)] ${isLeft ? 'right-1/2' : 'left-1/2'}`}>
                <div className={`h-full ${isCompleted ? 'bg-[#00FF66]' : isActive ? 'bg-gradient-to-r from-[#00FF66] to-[#00F0FF]' : 'bg-transparent'}`} />
              </div>

              {/* Tooltip & Info Card */}
              <div className={`w-full md:w-5/12 flex ${isLeft ? 'md:justify-end md:text-right' : 'md:justify-start md:text-left'} order-2 md:order-none mt-4 md:mt-0`}>
                <motion.div 
                  initial={{ opacity: 0.8, y: 10 }}
                  whileHover={{ opacity: 1, y: 0 }}
                  className={`relative bg-zinc-950 border-2 ${isActive ? 'border-[#00F0FF]' : isCompleted ? 'border-[#00FF66]' : 'border-zinc-800'} p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] w-full max-w-sm`}
                >
                  {isActive && (
                    <div className={`absolute top-0 ${isLeft ? 'right-0 -translate-y-1/2 translate-x-4' : 'left-0 -translate-y-1/2 -translate-x-4'} bg-[#00F0FF] text-black text-[10px] font-black uppercase px-2 py-1 rotate-3`}>
                      Next Quest
                    </div>
                  )}
                  <h3 className={`font-black uppercase tracking-tight text-lg mb-1 ${isActive ? 'text-white' : isCompleted ? 'text-zinc-300' : 'text-zinc-500'}`}>
                    {quest.title}
                  </h3>
                  <p className={`text-xs mb-3 line-clamp-2 ${isActive ? 'text-zinc-400' : 'text-zinc-600'}`}>
                    {quest.description}
                  </p>
                  <div className={`inline-block px-2 py-1 text-xs font-bold uppercase tracking-widest ${isLocked ? 'bg-zinc-900 text-zinc-600' : 'bg-black text-[#FF0055] border border-[#FF0055]'}`}>
                    +{quest.xp_bounty} XP
                  </div>
                </motion.div>
              </div>

              {/* Center Node */}
              <div className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center z-10 hidden md:flex">
                {isLocked ? (
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center border-4 transition-all duration-300 ${nodeStyle}`}>
                    {icon}
                  </div>
                ) : (
                  <Link href={`/quest/${quest.slug}`} className="relative flex items-center justify-center">
                    {ringEffect}
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center border-4 cursor-pointer transition-all duration-300 ${nodeStyle}`}>
                      {icon}
                    </div>
                  </Link>
                )}
              </div>
              
              {/* Mobile Node (visible only on small screens) */}
              <div className="md:hidden order-1 flex justify-center w-full mb-4">
                 {isLocked ? (
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center border-4 transition-all duration-300 ${nodeStyle}`}>
                    {icon}
                  </div>
                ) : (
                  <Link href={`/quest/${quest.slug}`} className="relative flex items-center justify-center">
                    {ringEffect}
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center border-4 cursor-pointer transition-all duration-300 ${nodeStyle}`}>
                      {icon}
                    </div>
                  </Link>
                )}
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
