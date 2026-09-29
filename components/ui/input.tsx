/**
 * 4RGE Brutalist Input
 * Replaces the base-ui Input primitive.
 * States: default / focus / error / disabled
 * All inputs: 2px border, no radius, monospace font.
 */

import * as React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, hasError, ...props }, ref) => {
    const base = [
      "flex h-11 w-full min-w-0 px-3 py-2",
      "bg-[#0B0D12] text-[#E8EAF0] font-mono text-sm",
      "border-2 rounded-none",
      "placeholder:text-[#8A92A6]/60",
      "transition-colors duration-120",
      "focus:outline-none",
      // Border color states
      hasError
        ? "border-[#FF0055] focus:border-[#FF0055]"
        : "border-[#262B38] focus:border-[#00F0FF]",
      // Disabled
      "disabled:pointer-events-none disabled:opacity-40 disabled:cursor-not-allowed",
      // File input
      "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[#E8EAF0]",
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <input
        ref={ref}
        type={type}
        data-slot="input"
        aria-invalid={hasError || undefined}
        className={base}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
