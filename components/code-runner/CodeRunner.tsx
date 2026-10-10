'use client';

/**
 * The one editor + phone + console component (doc 13 §3). Powers the sandbox,
 * lesson Run buttons and (via its parts) the practice workspace.
 * Student code runs only in the run frame on its own origin; nothing executes
 * in Next.js or on the app origin (non-negotiables 1 and 8).
 */

import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import dynamic from 'next/dynamic';
import { clearDraft, readDraft, writeDraft } from '@/lib/code/drafts';
import { Console } from './Console';
import { PhoneFrame } from './PhoneFrame';
import { RunFrame } from './RunFrame';
import { RunnerToolbar } from './RunnerToolbar';
import { useHydrated, useRunner, useRunnerState } from './hooks';
import type { Runner } from './runner';

const CodeEditor = dynamic(
  () => import('@/components/editor/CodeEditor').then((m) => m.CodeEditor),
  {
    ssr: false,
    loading: () => (
      <div className="h-full animate-pulse border border-border bg-surface motion-reduce:animate-none" />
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
  storageKey,
  compact = false,
  globalShortcuts = false,
  fileLabel = 'main.dart',
  onChange,
  toolbarExtra,
  handleRef,
  autoRun = false,
  prewarm = false,
  stdin = null,
  runtime,
  className = '',
}: {
  /** Known runtime of the code; 'dart' drops the phone pane on desktop. */
  runtime?: 'dart' | 'flutter';
  /**
   * Console input for stdin.readLineSync(). When not null, an Input box is
   * shown (one answer per line) and fed to the program on every run.
   */
  stdin?: string | null;
  initialCode: string;
  readOnly?: boolean;
  /** Analysis-server squiggles/completion/hover/format; needs a signed-in user. */
  intel?: boolean;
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
  const runner = useRunner();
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

  const inputId = useId();
  const [input, setInput] = useState(stdin ?? '');
  // Set synchronously so an autoRun on mount already has the input.
  runner.setStdin(stdin === null ? null : input);

  // A ref, not state: Strict Mode mounts effects twice in dev and this must run once.
  const autoRan = useRef(false);
  useEffect(() => {
    if (!autoRun || autoRan.current) return;
    autoRan.current = true;
    void runner.run(code.current);
  }, [autoRun, runner]);

  const inputBox =
    stdin === null ? null : (
      <div className="flex shrink-0 items-start gap-3 border-b border-line bg-surface px-3 py-2">
        <label
          htmlFor={`${inputId}-stdin`}
          className="pt-1.5 text-[13px] font-bold text-muted"
        >
          Input
        </label>
        <textarea
          id={`${inputId}-stdin`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={Math.min(4, Math.max(1, input.split('\n').length))}
          placeholder="What you'd type in the terminal, one answer per line"
          className="min-h-8 flex-1 resize-y rounded-[var(--radius-sm)] border border-line bg-[#0a101d] px-2.5 py-1.5 font-mono text-[13.5px] focus:border-straw/60 focus:outline-none"
        />
      </div>
    );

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
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
        <span className="font-mono text-xs text-muted">{fileLabel}</span>
        {readOnly && <span className="text-[12px] text-muted">Read-only</span>}
      </div>
      {useDraft && bannerOpen && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-2 border-b border-amber/60 bg-amber/10 px-3 py-2 text-xs"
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
      className="shrink-0 border-b border-border p-2"
    >
      {toolbarExtra}
    </RunnerToolbar>
  );

  // Code on the left, the result (phone, or console output) on the right.
  // The phone keeps the same element whatever the width, so a running app
  // is never remounted.
  if (compact) {
    const phone = runtime !== 'dart';
    return (
      <div
        className={`@container overflow-hidden rounded-[var(--radius-md)] border border-line bg-bg ${className}`}
      >
        {toolbar}
        <div className="grid @3xl:grid-cols-[minmax(0,1fr)_minmax(340px,42%)]">
          <div className="flex min-w-0 flex-col">
            {phone && inputBox}
            <div className="h-72 @3xl:h-[26rem]">{editor}</div>
            {phone && (
              <Console runner={runner} className="h-40 border-t border-line" />
            )}
          </div>
          {phone ? (
            <PhoneFrame
              runner={runner}
              showControls={false}
              className={`border-t border-line @3xl:border-l @3xl:border-t-0 ${mode === 'dart' ? 'h-32 @3xl:h-auto' : 'h-[32rem] @3xl:h-auto'}`}
            />
          ) : (
            <div className="flex min-h-0 flex-col border-t border-line @3xl:border-l @3xl:border-t-0">
              {inputBox}
              <HiddenFrame runner={runner} />
              <Console
                runner={runner}
                collapsible={false}
                className="h-48 @3xl:h-auto @3xl:flex-1"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  if (desktop && runtime === 'dart') {
    // Console programs have no screen: the output takes the right column.
    return (
      <div className={`flex min-h-0 flex-col ${className}`}>
        {toolbar}
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_clamp(340px,34vw,620px)]">
          <div className="min-h-0">{editor}</div>
          <div className="flex min-h-0 flex-col border-l border-line">
            {inputBox}
            <HiddenFrame runner={runner} />
            <Console
              runner={runner}
              collapsible={false}
              className="min-h-0 flex-1"
            />
          </div>
        </div>
      </div>
    );
  }

  if (desktop) {
    return (
      <div className={`flex min-h-0 flex-col ${className}`}>
        {toolbar}
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_clamp(340px,32vw,560px)]">
          <div className="flex min-h-0 flex-col">
            {inputBox}
            <div className="min-h-0 flex-1">{editor}</div>
            <Console
              runner={runner}
              className="h-44 shrink-0 border-t border-line"
            />
          </div>
          <PhoneFrame runner={runner} className="border-l border-line" />
        </div>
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
      {inputBox}
      <div
        role="tablist"
        aria-label="Sandbox panes"
        className="flex shrink-0 border-b border-border"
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
            className={`h-11 flex-1 text-[13px] font-bold focus-visible:outline-2 focus-visible:outline-cyan ${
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

/**
 * Console programs still run inside the sandboxed frame; it just isn't shown.
 * Invisible but inside the viewport: Chrome throttles cross-origin frames
 * that are off screen (see useHiddenRunner).
 */
function HiddenFrame({ runner }: { runner: Runner }) {
  return (
    <div
      aria-hidden="true"
      inert
      className="pointer-events-none fixed left-0 top-0 h-40 w-40 overflow-hidden opacity-0"
    >
      <RunFrame runner={runner} />
    </div>
  );
}
