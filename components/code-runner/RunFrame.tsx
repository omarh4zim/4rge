'use client';

import { useEffect } from 'react';
import { frameSrc } from '@/lib/code/frame-protocol';
import { useRunnerState } from './hooks';
import type { Runner } from './runner';

export const RUN_FRAME_ORIGIN = process.env.NEXT_PUBLIC_RUN_FRAME_ORIGIN ?? '';

/**
 * The sandboxed iframes on the run-frame origin (doc 13 §2). Student code only
 * ever runs in here: no allow-same-origin, so a frame gets an opaque origin and
 * can't reach the app's cookies or storage.
 *
 * Renders the visible frame and, when the runner keeps one, a hidden spare. They
 * are listed in generation order and keyed by generation, so promoting the spare
 * only unmounts the older iframe; the spare's DOM node never moves (that would reload it).
 */
export function RunFrame({ runner }: { runner: Runner }) {
  const active = useRunnerState(runner, (s) => s.frameGen);
  const spare = useRunnerState(runner, (s) => s.spareGen);

  useEffect(() => {
    window.addEventListener('message', runner.onMessage);
    return () => window.removeEventListener('message', runner.onMessage);
  }, [runner]);

  if (active === 0) return null;
  if (!RUN_FRAME_ORIGIN) {
    return (
      <p role="alert" className="p-4 text-sm text-danger">
        The preview isn&apos;t configured (NEXT_PUBLIC_RUN_FRAME_ORIGIN is
        missing).
      </p>
    );
  }

  const src = frameSrc(RUN_FRAME_ORIGIN, window.location.origin);
  const gens = [active, ...(spare !== null ? [spare] : [])].sort(
    (a, b) => a - b
  );
  return (
    <>
      {gens.map((gen) =>
        gen === active ? (
          <iframe
            key={gen}
            ref={(el) => runner.attachFrame(gen, el?.contentWindow ?? null)}
            src={src}
            sandbox="allow-scripts"
            title="App preview"
            data-testid="run-frame"
            className="absolute inset-0 block h-full w-full border-0 bg-white"
          />
        ) : (
          <iframe
            key={gen}
            ref={(el) => runner.attachFrame(gen, el?.contentWindow ?? null)}
            src={src}
            sandbox="allow-scripts"
            title="Preview (loading in the background)"
            aria-hidden
            tabIndex={-1}
            className="pointer-events-none invisible absolute inset-0 h-full w-full border-0"
          />
        )
      )}
    </>
  );
}
