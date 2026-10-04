'use client';

import { useEffect } from 'react';
import { frameSrc } from '@/lib/code/frame-protocol';
import { useRunnerState } from './hooks';
import type { Runner } from './runner';

export const RUN_FRAME_ORIGIN = process.env.NEXT_PUBLIC_RUN_FRAME_ORIGIN ?? '';

/**
 * The sandboxed iframe on the run-frame origin (doc 13 §2). Student code only
 * ever runs in here: no allow-same-origin, so it gets an opaque origin and can't
 * reach the app's cookies or storage. Created on the first Run, recreated on every full run.
 */
export function RunFrame({
  runner,
  className = '',
}: {
  runner: Runner;
  className?: string;
}) {
  const mounted = useRunnerState(runner, (s) => s.frameMounted);
  const gen = useRunnerState(runner, (s) => s.frameGen);

  useEffect(() => {
    window.addEventListener('message', runner.onMessage);
    return () => window.removeEventListener('message', runner.onMessage);
  }, [runner]);

  if (!mounted) return null;
  if (!RUN_FRAME_ORIGIN) {
    return (
      <p role="alert" className="p-4 text-sm text-danger">
        The preview isn&apos;t configured (NEXT_PUBLIC_RUN_FRAME_ORIGIN is
        missing).
      </p>
    );
  }
  return (
    <iframe
      key={gen}
      ref={(el) => runner.attachFrame(el?.contentWindow ?? null)}
      src={frameSrc(RUN_FRAME_ORIGIN, window.location.origin)}
      sandbox="allow-scripts"
      title="App preview"
      data-testid="run-frame"
      className={`block h-full w-full border-0 bg-white ${className}`}
    />
  );
}
