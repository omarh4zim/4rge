'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { cn } from '@/lib/utils';
import { RunFrame } from './RunFrame';
import { Runner } from './runner';

/**
 * A runner whose frame isn't normally shown: for running code the user
 * doesn't need to watch (verifying a reference solution against its checks).
 *
 * Chrome slows down or stops rendering cross-origin iframes that are off
 * screen or invisible (opacity 0), and a Flutter app that gets few frames
 * runs its checks too slowly (they timed out at left: -9999px, and again at
 * opacity 0 once a check typed twice and pressed a button). So while a
 * Flutter check runs, the frame is shown in a small panel in the corner;
 * the rest of the time it stays inside the viewport, transparent and inert.
 */
export function useHiddenRunner() {
  const [runner] = useState(() => new Runner());
  useEffect(() => () => runner.dispose(), [runner]);
  const showing = useSyncExternalStore(
    runner.store.subscribe,
    () => {
      const s = runner.store.getState();
      return (
        s.checking &&
        s.mode === 'flutter' &&
        (s.status === 'starting' || s.status === 'running')
      );
    },
    () => false
  );
  const frame = (
    <div
      aria-hidden={!showing}
      inert={!showing}
      className={cn(
        'fixed flex flex-col overflow-hidden',
        showing
          ? 'bottom-4 right-4 z-50 h-[min(680px,calc(100vh-2rem))] w-[min(360px,calc(100vw-2rem))] rounded-[var(--radius-lg)] border border-line bg-bg shadow-2xl'
          : 'pointer-events-none left-0 top-0 h-[640px] w-[360px] opacity-0'
      )}
    >
      {showing && (
        <p
          role="status"
          className="shrink-0 border-b border-line px-3 py-2 text-[13px] text-muted"
        >
          Running the reference solution against its checks…
        </p>
      )}
      <div className="min-h-0 flex-1">
        <RunFrame runner={runner} />
      </div>
    </div>
  );
  return { runner, frame };
}
