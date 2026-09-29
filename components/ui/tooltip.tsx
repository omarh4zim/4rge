/**
 * 4RGE Brutalist Tooltip
 * Client component — shows on hover/focus.
 * Follows neo-brutalist token: 2px border, hard shadow, mono text.
 */

"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}

function Tooltip({ content, children, side = "top", className }: TooltipProps) {
  const [open, setOpen] = React.useState(false);

  const positions: Record<string, string> = {
    top:    "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
    left:   "right-full top-1/2 -translate-y-1/2 mr-2",
    right:  "left-full top-1/2 -translate-y-1/2 ml-2",
  };

  const initials: Record<string, object> = {
    top:    { opacity: 0, y: 4 },
    bottom: { opacity: 0, y: -4 },
    left:   { opacity: 0, x: 4 },
    right:  { opacity: 0, x: -4 },
  };

  return (
    <div
      className={["relative inline-flex", className].filter(Boolean).join(" ")}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      <AnimatePresence>
        {open && (
          <motion.div
            role="tooltip"
            initial={{ opacity: 0, ...(initials[side] ?? {}) }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, ...(initials[side] ?? {}) }}
            transition={{ duration: 0.12 }}
            className={[
              "absolute z-50 w-max max-w-[200px] px-3 py-2",
              "bg-[#0B0D12] border-2 border-[#262B38] text-[#E8EAF0]",
              "font-mono text-[10px] uppercase tracking-wider leading-relaxed",
              "[box-shadow:var(--shadow-brutal)]",
              "pointer-events-none",
              positions[side],
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {content}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export { Tooltip };
