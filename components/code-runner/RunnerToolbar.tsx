'use client';

import { Play, RefreshCw, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRunnerState } from './hooks';
import type { RunStatus, Runner } from './runner';

export const STATUS_TEXT: Record<RunStatus, string> = {
  idle: 'Ready',
  compiling: 'Compiling…',
  starting: 'Starting…',
  running: 'Running',
  reloading: 'Hot reloading…',
  error: 'Error · see console',
};

const STATUS_COLOR: Record<RunStatus, string> = {
  idle: 'text-muted',
  compiling: 'text-amber',
  starting: 'text-amber',
  running: 'text-green',
  reloading: 'text-amber',
  error: 'text-danger',
};

/** Run (Ctrl/Cmd+Enter) · Hot reload (Ctrl/Cmd+S) · Restart, plus the run status. */
export function RunnerToolbar({
  runner,
  getCode,
  runLabel = 'Run',
  canReload = true,
  className = '',
  children,
}: {
  runner: Runner;
  getCode: () => string;
  runLabel?: string;
  /** False for read-only code: there are no edits to hot-reload. */
  canReload?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const status = useRunnerState(runner, (s) => s.status);
  const appAlive = useRunnerState(runner, (s) => s.appAlive);
  const mode = useRunnerState(runner, (s) => s.mode);
  const mounted = useRunnerState(runner, (s) => s.frameMounted);
  const busy = status === 'compiling' || status === 'reloading';

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <Button
        variant="primary"
        className="h-11"
        onClick={() => runner.run(getCode())}
        disabled={busy}
        title="Run (Ctrl/Cmd+Enter)"
      >
        <Play aria-hidden /> {runLabel}
      </Button>
      {canReload && (
        <Button
          variant="secondary"
          className="h-11"
          onClick={() => runner.reload(getCode())}
          disabled={busy || !appAlive || mode !== 'flutter'}
          title="Hot reload keeps the app's state (Ctrl/Cmd+S)"
        >
          <RefreshCw aria-hidden />{' '}
          <span className="hidden sm:inline">Hot reload</span>
          <span className="sm:hidden">Reload</span>
        </Button>
      )}
      <Button
        variant="outline"
        className="h-11"
        onClick={() => runner.restart(getCode())}
        disabled={busy || !mounted}
        title="Restart from a clean state"
        aria-label="Restart"
      >
        <RotateCcw aria-hidden />{' '}
        <span className="hidden sm:inline">Restart</span>
      </Button>
      {children}
      <span
        role="status"
        data-testid="run-status"
        data-status={status}
        className={`ml-auto font-mono text-xs ${STATUS_COLOR[status]}`}
      >
        {STATUS_TEXT[status]}
      </span>
    </div>
  );
}
