import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * A surface. `tone` says what kind: plain steel, a raised control area,
 * a heated one (the next thing to do), or the tutor's space.
 */
export function Panel({
  tone = 'steel',
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  tone?: 'steel' | 'raised' | 'heat' | 'tutor' | 'inset';
}) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-lg)] border',
        tone === 'steel' &&
          'steel-grain border-line bg-surface shadow-[var(--shadow-bevel)]',
        tone === 'raised' &&
          'border-line bg-raised shadow-[var(--shadow-raised)]',
        tone === 'heat' &&
          'border-ember/45 bg-[linear-gradient(180deg,rgb(255_106_43/0.10),rgb(18_27_46/0.9))] shadow-[var(--shadow-heat)]',
        tone === 'tutor' &&
          'border-tutor/35 bg-[linear-gradient(180deg,rgb(165_124_240/0.08),var(--color-surface))]',
        tone === 'inset' && 'border-line bg-[#0a101d]',
        className
      )}
      {...props}
    />
  );
}

/** Small status/label chip. Rounded pill; color = meaning. */
export function Chip({
  tone = 'steel',
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: 'steel' | 'ember' | 'temper' | 'straw' | 'tutor' | 'danger' | 'raw';
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[12.5px] font-bold leading-none',
        tone === 'steel' && 'border-line bg-raised text-muted',
        tone === 'raw' && 'border-raw/40 bg-raw/10 text-[#c3cbe0]',
        tone === 'ember' && 'border-ember/45 bg-ember/12 text-[#ffc6a8]',
        tone === 'temper' && 'border-temper/45 bg-temper/12 text-[#c7d6ff]',
        tone === 'straw' && 'border-straw/45 bg-straw/10 text-[#ffe6a6]',
        tone === 'tutor' && 'border-tutor/45 bg-tutor/12 text-[#dcccff]',
        tone === 'danger' && 'border-danger/45 bg-danger/12 text-[#ffc9cb]',
        className
      )}
      {...props}
    />
  );
}

export type Level = 'new' | 'learning' | 'got_it';

export const LEVEL_TEXT: Record<Level, string> = {
  new: 'New',
  learning: 'Learning',
  got_it: 'Got it',
};

/** The temper mark: raw steel → glowing ember → tempered blue. */
export function LevelMark({
  level,
  size = 'md',
  className,
}: {
  level: Level;
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label={LEVEL_TEXT[level]}
      className={cn(
        'inline-block shrink-0 rotate-45 rounded-[3px] border',
        size === 'sm' ? 'size-2.5' : 'size-3.5',
        level === 'new' && 'border-raw/70 bg-transparent',
        level === 'learning' &&
          'border-ember bg-ember shadow-[0_0_10px_2px_rgb(255_106_43/0.55)]',
        level === 'got_it' &&
          'border-temper bg-[linear-gradient(135deg,var(--color-straw),var(--color-temper)_55%)] shadow-[0_0_8px_1px_rgb(94_139_255/0.45)]',
        className
      )}
    />
  );
}
