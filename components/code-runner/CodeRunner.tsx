'use client';

/**
 * The one editor + phone + console component (doc 13 §3). Powers the sandbox,
 * shared snippets, lesson Run buttons and (via its parts) the item workspace.
 * Student code runs only in the run frame on its own origin; nothing executes
 * in Next.js or on the app origin (non-negotiables 1 and 8).
 */

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import dynamic from 'next/dynamic';
import { clearDraft, readDraft, writeDraft } from '@/lib/code/drafts';
import { Console } from './Console';
import { PhoneFrame } from './PhoneFrame';
import { RunnerToolbar } from './RunnerToolbar';
import { useHydrated, useRunner, useRunnerState } from './hooks';
import type { Runner } from './runner';

const CodeEditor = dynamic(
  () => import('@/components/editor/CodeEditor').then((m) => m.CodeEditor),
  {
    ssr: false,
    loading: () => (
      <div className="h-full animate-pulse border-2 border-border bg-surface motion-reduce:animate-none" />
    ),
  }
);

const DESKTOP = '(min-width: 1024px)';
function subscribe(cb: () => void) {
  const mq = window.matchMedia(DESKTOP);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}
export function useIsDesktop() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP).matches,
    () => true
  );
}

type Tab = 'code' | 'phone' | 'console';

export type CodeRunnerHandle = { getCode(): string; runner: Runner };

export function CodeRunner({
  initialCode,
  readOnly = false,
  intel = true,
  snippetSlug,
  snippetVersion,
  storageKey,
  compact = false,
  globalShortcuts = false,
  fileLabel = 'main.dart',
  onChange,
  toolbarExtra,
  handleRef,
  autoRun = false,
  prewarm = false,
  className = '',
}: {
  initialCode: string;
  readOnly?: boolean;
  /** Analysis-server squiggles/completion/hover/format; needs a signed-in user. */
  intel?: boolean;
  /** Run someone's public snippet by slug (works signed out; the server loads the code). */
  snippetSlug?: string;
  /** The snippet's updated_at as shown; the server refuses to run newer code (409). */
  snippetVersion?: string;
  /** Keep unsaved edits in local storage under this key. */
  storageKey?: string;
  /** Stacked layout for inline use (lesson code blocks). */
  compact?: boolean;
  /** Ctrl/Cmd+Enter and Ctrl/Cmd+S work anywhere on the page (sandbox). */
  globalShortcuts?: boolean;
  fileLabel?: string;
  onChange?: (code: string) => void;
  toolbarExtra?: React.ReactNode;
  handleRef?: React.Ref<CodeRunnerHandle>;
  /** Run once on mount. Only for code the learner just asked to run (a lesson's Run button), never shared code. */
  autoRun?: boolean;
  /** Load the run frame (SDK + framework, no user code) shortly after mount, so the first Run is fast. */
  prewarm?: boolean;
  className?: string;
}) {
  const runner = useRunner({ snippetSlug, snippetVersion });
  const desktop = useIsDesktop();
  const [tab, setTab] = useState<Tab>('code');
  const mode = useRunnerState(runner, (s) => s.mode);

  // Draft recovery. Storage is client-only, so the restored draft is used only once
  // hydrated (the server render and the first client render both use initialCode).
  const hydrated = useHydrated();
  const [initialDraft] = useState(() =>
    storageKey && !readOnly && typeof window !== 'undefined'
      ? readDraft(storageKey)
      : null
  );
  const [discarded, setDiscarded] = useState(false);
  const [bannerOpen, setBannerOpen] = useState(true);
  const useDraft =
    hydrated &&
    initialDraft !== null &&
    initialDraft !== initialCode &&
    !discarded;
  const seedCode = useDraft ? initialDraft : initialCode;
  const code = useRef(seedCode);
  useEffect(() => {
    code.current = seedCode;
    if (seedCode !== initialCode) onChange?.(seedCode);
    // Runs when the seed switches (hydration picked up a draft, or it was discarded).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedCode]);

  const getCode = useCallback(() => code.current, []);
  useEffect(() => {
    if (!prewarm) return;
    const t = setTimeout(() => runner.prewarm(), 800);
    return () => clearTimeout(t);
  }, [prewarm, runner]);

  // A ref, not state: Strict Mode mounts effects twice in dev and this must run once.
  const autoRan = useRef(false);
  useEffect(() => {
    if (!autoRun || autoRan.current || snippetSlug) return;
    autoRan.current = true;
    void runner.run(code.current);
  }, [autoRun, runner, snippetSlug]);

  useImperativeHandle(handleRef, () => ({ getCode, runner }), [
    getCode,
    runner,
  ]);

  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleChange = (next: string) => {
    code.current = next;
    onChange?.(next);
    if (storageKey && !readOnly) {
      if (draftTimer.current) clearTimeout(draftTimer.current);
      draftTimer.current = setTimeout(() => writeDraft(storageKey, next), 400);
    }
  };

  const run = useCallback(() => {
    void runner.run(code.current);
  }, [runner]);
  const reload = useCallback(() => {
    void runner.reload(code.current);
  }, [runner]);

  // On small screens, jump to where the result appears.
  useEffect(() => {
    if (desktop || compact) return;
    return runner.store.subscribe((s, prev) => {
      if (s.status === prev.status) return;
      if (s.status === 'starting')
        setTab(s.mode === 'dart' ? 'console' : 'phone');
      if (s.status === 'error') setTab((t) => (t === 'code' ? t : 'console'));
    });
  }, [runner, desktop, compact]);

  useEffect(() => {
    if (!globalShortcuts) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        run();
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        reload();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [globalShortcuts, run, reload]);

  const editor = (
    <section aria-label="Code" className="flex h-full min-h-0 flex-col">
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b-2 border-border px-3">
        <span className="font-mono text-xs text-muted">{fileLabel}</span>
        {readOnly && (
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
            Read-only
          </span>
        )}
      </div>
      {useDraft && bannerOpen && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-2 border-b-2 border-amber/60 bg-amber/10 px-3 py-2 text-xs"
        >
          <span>We restored your unsaved changes.</span>
          <button
            type="button"
            className="font-bold text-amber underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
            onClick={() => {
              if (storageKey) clearDraft(storageKey);
              onChange?.(initialCode);
              setDiscarded(true);
            }}
          >
            Discard them
          </button>
          <button
            type="button"
            className="ml-auto text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-cyan"
            onClick={() => setBannerOpen(false)}
          >
            Keep
          </button>
        </div>
      )}
      <div className="min-h-0 flex-1">
        <CodeEditor
          key={useDraft ? 'draft' : 'initial'}
          initialValue={seedCode}
          onChange={handleChange}
          onRun={run}
          onSave={reload}
          intel={intel && !readOnly}
          readOnly={readOnly}
          label={readOnly ? 'Shared code (read-only)' : 'Code editor'}
        />
      </div>
    </section>
  );

  const toolbar = (
    <RunnerToolbar
      runner={runner}
      getCode={getCode}
      canReload={!readOnly}
      className="shrink-0 border-b-2 border-border p-2"
    >
      {toolbarExtra}
    </RunnerToolbar>
  );

  if (compact) {
    return (
      <div
        className={`flex flex-col border-2 border-border bg-bg ${className}`}
      >
        {toolbar}
        <div className="h-64">{editor}</div>
        <PhoneFrame
          runner={runner}
          showControls={false}
          className={`border-t-2 border-border ${mode === 'dart' ? 'h-32' : 'h-[28rem]'}`}
        />
        <Console runner={runner} className="h-44 border-t-2 border-border" />
      </div>
    );
  }

  if (desktop) {
    return (
      <div className={`flex min-h-0 flex-col ${className}`}>
        {toolbar}
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,3fr)_minmax(320px,2fr)]">
          <div className="min-h-0 border-r-2 border-border">{editor}</div>
          <PhoneFrame runner={runner} />
        </div>
        <Console
          runner={runner}
          className="h-48 shrink-0 border-t-2 border-border"
        />
      </div>
    );
  }

  // Phone/tablet: Code · Phone · Console tabs. All three stay mounted so the app keeps running.
  const tabs: [Tab, string][] = [
    ['code', 'Code'],
    ['phone', 'Phone'],
    ['console', 'Console'],
  ];
  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      {toolbar}
      <div
        role="tablist"
        aria-label="Sandbox panes"
        className="flex shrink-0 border-b-2 border-border"
      >
        {tabs.map(([id, label]) => (
          <button
            key={id}
            id={`runner-tab-${id}`}
            role="tab"
            type="button"
            aria-selected={tab === id}
            aria-controls={`runner-pane-${id}`}
            onClick={() => setTab(id)}
            className={`h-11 flex-1 font-mono text-xs font-bold uppercase tracking-widest focus-visible:outline-2 focus-visible:outline-cyan ${
              tab === id
                ? 'bg-surface text-cyan [box-shadow:inset_0_-2px_0_var(--color-cyan)]'
                : 'text-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        id="runner-pane-code"
        role="tabpanel"
        aria-labelledby="runner-tab-code"
        hidden={tab !== 'code'}
        className="min-h-0 flex-1"
      >
        {editor}
      </div>
      <div
        id="runner-pane-phone"
        role="tabpanel"
        aria-labelledby="runner-tab-phone"
        className={`min-h-0 flex-1 ${tab === 'phone' ? 'flex' : 'hidden'} flex-col`}
      >
        <PhoneFrame runner={runner} className="flex-1" />
      </div>
      <div
        id="runner-pane-console"
        role="tabpanel"
        aria-labelledby="runner-tab-console"
        className={`min-h-0 flex-1 ${tab === 'console' ? 'flex' : 'hidden'} flex-col`}
      >
        <Console runner={runner} collapsible={false} className="flex-1" />
      </div>
    </div>
  );
}
