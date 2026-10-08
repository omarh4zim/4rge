'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useStore } from 'zustand';
import { Runner, type RunnerState } from './runner';

/** One Runner for the lifetime of the component that owns it. */
export function useRunner(
  opts: { snippetSlug?: string; snippetVersion?: string } = {}
) {
  const [runner] = useState(() => new Runner(opts));
  useEffect(() => () => runner.dispose(), [runner]);
  return runner;
}

export function useRunnerState<T>(
  runner: Runner,
  select: (s: RunnerState) => T
): T {
  return useStore(runner.store, select);
}

const noopSubscribe = () => () => {};
/** False during SSR and the hydration render, true afterwards. */
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}
