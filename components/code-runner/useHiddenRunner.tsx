'use client';

import { useEffect, useState } from 'react';
import { RunFrame } from './RunFrame';
import { Runner } from './runner';

/**
 * A runner whose frame is mounted off screen: for running code the user
 * doesn't need to watch (verifying a reference solution against its checks).
 */
export function useHiddenRunner() {
  const [runner] = useState(() => new Runner());
  useEffect(() => () => runner.dispose(), [runner]);
  const frame = (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed -left-[9999px] top-0 h-[640px] w-[360px] overflow-hidden"
    >
      <RunFrame runner={runner} />
    </div>
  );
  return { runner, frame };
}
