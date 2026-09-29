/**
 * 4RGE Brutalist Button
 * Variants: primary | secondary | ghost | danger | outline
 * Sizes: sm | md | lg | icon
 * States: default / hover / focus-visible / active (press-down) / disabled
 *
 * PRESS STATE: shadow collapses + element translates 2px down/right on :active.
 * No gradients — flat color fills only (gradients reserved for hero/celebration).
 */

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

const buttonVariants = cva(
  // Base — applies to every button
  [
    "inline-flex items-center justify-center gap-2 shrink-0 select-none",
    "font-mono font-bold uppercase tracking-widest",
    "border-2 transition-colors",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00F0FF]",
    "disabled:pointer-events-none disabled:opacity-40",
    // Press state via .press-down utility class (CSS file)
    "press-down",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        /** Solid cyan — primary CTA */
        primary: [
          "bg-[#00F0FF] text-black border-[#00F0FF]",
          "hover:bg-transparent hover:text-[#00F0FF]",
          "[box-shadow:var(--shadow-brutal-cyan)]",
          "hover:[box-shadow:6px_6px_0px_0px_#00F0FF]",
        ],
        /** Solid green — success / submit */
        success: [
          "bg-[#00FF66] text-black border-[#00FF66]",
          "hover:bg-transparent hover:text-[#00FF66]",
          "[box-shadow:var(--shadow-brutal-green)]",
          "hover:[box-shadow:6px_6px_0px_0px_#00FF66]",
        ],
        /** Solid red — danger / destructive */
        danger: [
          "bg-[#FF0055] text-white border-[#FF0055]",
          "hover:bg-transparent hover:text-[#FF0055]",
          "[box-shadow:var(--shadow-brutal-red)]",
          "hover:[box-shadow:6px_6px_0px_0px_#FF0055]",
        ],
        /** Dark fill + colored border — secondary action */
        secondary: [
          "bg-[#1A1E28] text-[#E8EAF0] border-[#262B38]",
          "hover:border-[#00F0FF] hover:text-[#00F0FF]",
          "[box-shadow:var(--shadow-brutal)]",
        ],
        /** Transparent — navigation / ghost */
        ghost: [
          "bg-transparent text-[#8A92A6] border-transparent",
          "hover:bg-[#1A1E28] hover:text-[#E8EAF0] hover:border-[#262B38]",
        ],
        /** Explicit border, no fill */
        outline: [
          "bg-transparent text-[#E8EAF0] border-[#262B38]",
          "hover:border-[#00F0FF] hover:text-[#00F0FF]",
          "[box-shadow:var(--shadow-brutal)]",
        ],
      },
      size: {
        sm:   "h-8  px-3 text-[10px] [&_svg]:size-3.5",
        md:   "h-10 px-4 text-xs    [&_svg]:size-4",
        lg:   "h-12 px-6 text-sm    [&_svg]:size-4",
        icon: "h-9  w-9  p-0        [&_svg]:size-4",
        "icon-sm": "h-7 w-7 p-0    [&_svg]:size-3.5",
        "icon-lg": "h-11 w-11 p-0  [&_svg]:size-5",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    const classes = [buttonVariants({ variant, size }), className]
      .filter(Boolean)
      .join(" ");

    return <button ref={ref} className={classes} {...props} />;
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
