import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface QuestCompletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNextQuest: () => void;
  xpEarned: number;
  streakCount: number;
}

export function QuestCompletionModal({ isOpen, onClose, onNextQuest, xpEarned, streakCount }: QuestCompletionModalProps) {
  const [showBadge, setShowBadge] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // Trigger confetti
      const duration = 3000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 5,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ['#0ea5e9', '#38bdf8', '#fbbf24']
        });
        confetti({
          particleCount: 5,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ['#0ea5e9', '#38bdf8', '#fbbf24']
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };
      
      // Respect prefers-reduced-motion
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!prefersReducedMotion) {
        frame();
      }
      
      // Animate badge after a short delay
      setTimeout(() => setShowBadge(true), 500);
    } else {
      setShowBadge(false);
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={(open: boolean) => !open && onClose()}>
      <DialogContent className="sm:max-w-md bg-slate-900 border-slate-800 text-slate-100">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-blue-500">
            Quest Completed!
          </DialogTitle>
        </DialogHeader>
        
        <div className="flex flex-col items-center justify-center py-6 space-y-6">
          {/* Animated Badge */}
          <div 
            className={`w-32 h-32 rounded-full bg-gradient-to-tr from-sky-400 to-blue-600 p-1 transition-all duration-700 ease-out transform ${
              showBadge ? 'scale-100 rotate-0 opacity-100' : 'scale-50 -rotate-12 opacity-0'
            }`}
          >
            <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center border-4 border-slate-900/50 relative overflow-hidden">
              <div className="absolute inset-0 bg-sky-400/20 blur-md rounded-full"></div>
              <span className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-yellow-300 to-yellow-600">
                +{xpEarned}
              </span>
            </div>
          </div>
          
          <p className="text-slate-300 font-medium">XP Earned</p>

          <div className="flex items-center gap-2 bg-slate-800/50 px-4 py-2 rounded-full border border-slate-700/50">
            <span className="text-orange-500 text-xl">🔥</span>
            <span className="font-bold text-slate-200">{streakCount} Day Streak</span>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2 mt-4">
          <Button 
            variant="outline" 
            onClick={onClose}
            className="border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-slate-100"
          >
            Review Code
          </Button>
          <Button 
            onClick={onNextQuest}
            className="bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-semibold shadow-lg shadow-blue-900/20"
          >
            Next Quest
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
