'use client';

import { motion, useReducedMotion } from 'framer-motion';

const LINES: { text: string; tone: 'cmd' | 'ok' | 'muted' }[] = [
  { text: '$ 4rge run lib/main.dart', tone: 'cmd' },
  { text: 'Compiling with the real Flutter SDK…', tone: 'muted' },
  { text: '✓ App running in the phone preview', tone: 'ok' },
  { text: '$ 4rge submit', tone: 'cmd' },
  { text: 'Running flutter test on the grader…', tone: 'muted' },
  { text: '✓ 3/3 checks passed  +50 XP', tone: 'ok' },
];

const TONE = {
  cmd: 'text-text',
  ok: 'text-green',
  muted: 'text-muted',
} as const;

/** Left column of the auth screens: brand + an honest mini terminal. */
export function BrandPanel() {
  const reduce = useReducedMotion();

  return (
    <div className="relative flex h-full flex-col justify-between gap-10 overflow-hidden p-10 xl:p-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:32px_32px] opacity-40"
      />

      <div className="relative space-y-6">
        <h2 className="max-w-md text-4xl font-black uppercase leading-[1.05] tracking-tight text-text xl:text-5xl">
          Learn Dart &amp; Flutter by{' '}
          <span className="text-cyan">building</span>.
        </h2>
        <p className="max-w-md text-muted">
          Real compiler, real tests, instant feedback. Join your class with a
          code, or learn at your own pace.
        </p>
      </div>

      <div
        className="relative max-w-md border-2 border-border bg-bg font-mono text-sm [box-shadow:var(--shadow-brutal-cyan)]"
        aria-label="Example: running and submitting a Flutter app"
        role="img"
      >
        <div className="flex items-center gap-2 border-b-2 border-border px-3 py-2">
          <span className="size-3 border-2 border-magenta" />
          <span className="size-3 border-2 border-amber" />
          <span className="size-3 border-2 border-green" />
          <span className="ml-2 text-xs text-muted">terminal</span>
        </div>
        <div className="space-y-1.5 p-4" aria-hidden="true">
          {LINES.map((line, i) => (
            <motion.p
              key={i}
              className={TONE[line.tone]}
              initial={reduce ? false : { opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                delay: reduce ? 0 : 0.3 + i * 0.45,
                duration: 0.2,
                ease: 'easeOut',
              }}
            >
              {line.text}
            </motion.p>
          ))}
          <motion.span
            className="inline-block h-4 w-2 bg-cyan align-middle"
            animate={reduce ? undefined : { opacity: [1, 0, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
        </div>
      </div>
    </div>
  );
}
