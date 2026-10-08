/**
 * 4RGE Brutalist Card
 * Always has 2px border + hard shadow. No border-radius above 6px.
 * Variants: default | elevated | inset | ghost
 */

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

const cardVariants = cva(
  'relative flex flex-col overflow-hidden border-2 text-[#E8EAF0]',
  {
    variants: {
      variant: {
        default: [
          'bg-[#12151C] border-[#262B38]',
          '[box-shadow:var(--shadow-brutal)]',
        ],
        elevated: [
          'bg-[#1A1E28] border-[#262B38]',
          '[box-shadow:var(--shadow-brutal-lg)]',
        ],
        /** Cyan-accented — for active/featured state */
        accent: [
          'bg-[#12151C] border-[#00F0FF]',
          '[box-shadow:var(--shadow-brutal-cyan)]',
        ],
        /** No shadow — for items inside another card */
        inset: ['bg-[#0B0D12] border-[#262B38]'],
        /** No bg, no shadow — just a bordered frame */
        ghost: ['bg-transparent border-[#262B38]'],
      },
      radius: {
        none: 'rounded-none',
        sm: 'rounded-[4px]',
        md: 'rounded-[6px]',
      },
    },
    defaultVariants: {
      variant: 'default',
      radius: 'sm',
    },
  }
);

export interface CardProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

function Card({ className, variant, radius, ...props }: CardProps) {
  return (
    <div
      data-slot="card"
      className={[cardVariants({ variant, radius }), className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}

function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="card-header"
      className={['flex flex-col gap-1 px-5 pt-5', className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}

function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="card-title"
      className={[
        'font-black text-base uppercase tracking-tight text-[#E8EAF0]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}

function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      data-slot="card-description"
      className={['text-sm text-[#8A92A6]', className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}

function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="card-content"
      className={['px-5 pb-5', className].filter(Boolean).join(' ')}
      {...props}
    />
  );
}

function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="card-footer"
      className={[
        'flex items-center px-5 py-3 border-t-2 border-[#262B38] border-dashed bg-[#0B0D12]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
};
