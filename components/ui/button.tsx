/**
 * Forge buttons. Variants carry meaning, not decoration:
 *   heat     the one action that makes something happen (Run, Check, Publish)
 *   steel    an ordinary action
 *   ghost    navigation and low-emphasis actions
 *   temper   confirming something is done or correct
 *   danger   destructive
 */

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  [
    'relative inline-flex shrink-0 select-none items-center justify-center gap-2',
    'rounded-[var(--radius-md)] font-sans font-bold leading-none',
    'transition-[background-color,box-shadow,color,transform,border-color] duration-200 ease-[var(--ease-forge)]',
    'active:translate-y-px',
    'disabled:pointer-events-none disabled:opacity-45',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-straw',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        heat: [
          'text-[#1a0a03] bg-[linear-gradient(180deg,var(--color-ember-hot),var(--color-ember))]',
          'shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_6px_20px_-8px_rgb(255_106_43/0.7)]',
          'hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.4),0_10px_28px_-6px_rgb(255_106_43/0.85)]',
          'hover:bg-[linear-gradient(180deg,#ffb27a,var(--color-ember-hot))]',
        ],
        steel: [
          'border border-line bg-raised text-text shadow-[var(--shadow-bevel)]',
          'hover:border-line-strong hover:bg-[#21304f]',
        ],
        ghost: ['text-muted hover:bg-raised hover:text-text'],
        temper: [
          'border border-temper/50 bg-temper/15 text-[#cfdcff]',
          'hover:bg-temper/25',
        ],
        danger: [
          'border border-danger/50 bg-danger/12 text-[#ffd0d2]',
          'hover:bg-danger/22',
        ],
        // Legacy names used by older screens.
        primary: [
          'text-[#1a0a03] bg-[linear-gradient(180deg,var(--color-ember-hot),var(--color-ember))]',
          'shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_6px_20px_-8px_rgb(255_106_43/0.7)]',
        ],
        secondary: [
          'border border-line bg-raised text-text shadow-[var(--shadow-bevel)]',
          'hover:border-line-strong',
        ],
        outline: ['border border-line text-text hover:bg-raised'],
        success: [
          'border border-temper/50 bg-temper/15 text-[#cfdcff] hover:bg-temper/25',
        ],
      },
      size: {
        sm: 'h-8 px-3 text-[13px] [&_svg]:size-3.5',
        md: 'h-10 px-4 text-[14px] [&_svg]:size-4',
        lg: 'h-12 px-6 text-[15px] [&_svg]:size-[18px]',
        icon: 'h-9 w-9 p-0 [&_svg]:size-4',
        'icon-sm': 'h-7 w-7 p-0 [&_svg]:size-3.5',
        'icon-lg': 'h-11 w-11 p-0 [&_svg]:size-5',
      },
    },
    defaultVariants: { variant: 'steel', size: 'md' },
  }
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Shows a spinner and disables the button. */
  pending?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, pending, disabled, children, ...props },
    ref
  ) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending && <Spinner />}
      {children}
    </button>
  )
);
Button.displayName = 'Button';

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent',
        className
      )}
    />
  );
}

export { Button, buttonVariants };
