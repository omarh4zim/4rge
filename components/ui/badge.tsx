/**
 * 4RGE Brutalist Badge
 * Inline chips for XP, track labels, status, level.
 * Flat fill, 2px border, mono uppercase.
 */

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

const badgeVariants = cva(
  'inline-flex items-center gap-1 border-2 font-mono font-bold uppercase tracking-widest whitespace-nowrap',
  {
    variants: {
      variant: {
        cyan: 'bg-[#00F0FF]/10 border-[#00F0FF] text-[#00F0FF]',
        green: 'bg-[#00FF66]/10 border-[#00FF66] text-[#00FF66]',
        red: 'bg-[#FF0055]/10 border-[#FF0055] text-[#FF0055]',
        amber: 'bg-[#FFC94D]/10 border-[#FFC94D] text-[#FFC94D]',
        default: 'bg-[#1A1E28] border-[#262B38] text-[#8A92A6]',
        solid: 'bg-[#262B38] border-[#262B38] text-[#E8EAF0]',
      },
      size: {
        sm: 'text-[9px] px-1.5 py-0.5',
        md: 'text-[10px] px-2 py-1',
        lg: 'text-xs px-3 py-1.5',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <span
      className={[badgeVariants({ variant, size }), className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
