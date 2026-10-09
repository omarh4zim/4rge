import * as React from 'react';
import { cn } from '@/lib/utils';

const field = [
  'w-full min-w-0 rounded-[var(--radius-md)] border bg-[#0a101d] text-text',
  'shadow-[inset_0_1px_2px_rgb(0_0_0/0.35)] placeholder:text-faint',
  'transition-[border-color,box-shadow] duration-150',
  'focus:outline-none focus:border-straw/70 focus:shadow-[0_0_0_3px_rgb(245_196_81/0.15)]',
  'disabled:cursor-not-allowed disabled:opacity-50',
];

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError, ...props }, ref) => (
    <input
      ref={ref}
      data-slot="input"
      aria-invalid={hasError || undefined}
      className={cn(
        field,
        'h-11 px-3.5 text-[15px]',
        hasError ? 'border-danger/70' : 'border-line',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError, ...props }, ref) => (
    <textarea
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        field,
        'min-h-24 resize-y px-3.5 py-2.5 text-[15px] leading-relaxed',
        hasError ? 'border-danger/70' : 'border-line',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

export { Input, Textarea };
