'use client';

import { useEffect, useState } from 'react';
import { RunFrame } from './RunFrame';
import { Runner } from './runner';

/**
 * A runner whose frame isn't shown: for running code the user doesn't need
 * to watch (verifying a reference solution against its checks).
 *
 * The frame stays inside the viewport, only transparent and inert: Chrome
 * stops rendering cross-origin iframes that are off screen, and a Flutter app
 * that never gets a frame never runs its checks (they timed out when this
 * sat at left: -9999px).
 */
export function useHiddenRunner() {
  const [runner] = useState(() => new Runner());
  useEffect(() => () => runner.dispose(), [runner]);
  const frame = (
    <div
      aria-hidden="true"
      inert
      className="pointer-events-none fixed left-0 top-0 h-[640px] w-[360px] overflow-hidden opacity-0"
    >
      <RunFrame runner={runner} />
    </div>
  );
  return { runner, frame };
}
