'use client';

/**
 * Practice / quest workspace (doc 05: instructions · editor · phone/tests).
 * R3 scope: instructions, the editor and draft autosave. Running code arrives
 * with the compile service (R4) and grading with the runner (R5); until then
 * Run and Submit are visibly disabled. Nothing is executed in the browser or
 * in Next.js (non-negotiable 1).
 */

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { Play, Send, RotateCcw, Smartphone, ListChecks } from 'lucide-react';
import { Markdown } from '@/components/content/Markdown';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable';
import { createClient } from '@/lib/supabase/client';

const CodeEditor = dynamic(
  () => import('@/components/editor/CodeEditor').then((m) => m.CodeEditor),
  {
    ssr: false,
    loading: () => (
      <div className="h-full animate-pulse border-2 border-border bg-surface" />
    ),
  }
);

const DESKTOP = '(min-width: 1024px)';
function subscribe(cb: () => void) {
  const mq = window.matchMedia(DESKTOP);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}
/** One layout at a time, so only one editor instance is ever mounted. */
function useIsDesktop() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP).matches,
    () => true
  );
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error';
type MobileTab = 'instructions' | 'code' | 'checks';

const SAVE_TEXT: Record<SaveState, string> = {
  idle: '',
  saving: 'Saving…',
  saved: 'Draft saved',
  error: "Couldn't save your draft. Check your connection.",
};

function checksList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((c) =>
      typeof c === 'string'
        ? c
        : c && typeof c === 'object' && 'name' in c
          ? String((c as { name: unknown }).name)
          : null
    )
    .filter((c): c is string => Boolean(c));
}

export function ItemWorkspace({
  itemId,
  kind,
  instructions,
  starterCode,
  draftCode,
  visibleChecks,
  canSave,
}: {
  itemId: string;
  kind: 'practice' | 'quest';
  instructions: string;
  starterCode: string;
  draftCode: string | null;
  visibleChecks: unknown;
  /** Only members get drafts saved (RLS would refuse otherwise). */
  canSave: boolean;
}) {
  const [code, setCode] = useState(draftCode ?? starterCode);
  const [save, setSave] = useState<SaveState>('idle');
  const [editorKey, setEditorKey] = useState(0);
  const [tab, setTab] = useState<MobileTab>('code');
  const lastSaved = useRef(draftCode ?? starterCode);
  const checks = checksList(visibleChecks);
  const desktop = useIsDesktop();

  // Debounced draft autosave to item_progress (own row, draft_code only).
  useEffect(() => {
    if (!canSave || code === lastSaved.current) return;
    const t = setTimeout(async () => {
      setSave('saving');
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return setSave('error');
      const { data: updated, error } = await supabase
        .from('item_progress')
        .update({ draft_code: code })
        .eq('user_id', user.id)
        .eq('item_id', itemId)
        .select('item_id');
      let failed = Boolean(error);
      if (!error && !updated?.length) {
        const { error: insertError } = await supabase
          .from('item_progress')
          .insert({ user_id: user.id, item_id: itemId, draft_code: code });
        failed = Boolean(insertError);
      }
      if (!failed) lastSaved.current = code;
      setSave(failed ? 'error' : 'saved');
    }, 1000);
    return () => clearTimeout(t);
  }, [code, canSave, itemId]);

  const instructionsPane = (
    <section aria-label="Instructions" className="h-full overflow-y-auto p-5">
      {instructions ? (
        <Markdown>{instructions}</Markdown>
      ) : (
        <p className="text-sm text-muted">No instructions for this item.</p>
      )}
    </section>
  );

  const editorPane = (
    <section aria-label="Code" className="flex h-full flex-col">
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b-2 border-border px-3">
        <span className="font-mono text-xs text-muted">lib/main.dart</span>
        <div className="flex items-center gap-2">
          <span
            role="status"
            className={`hidden text-xs sm:inline ${save === 'error' ? 'text-danger' : 'text-muted'}`}
          >
            {canSave ? SAVE_TEXT[save] : 'Enroll to save drafts'}
          </span>
          <button
            type="button"
            onClick={() => {
              setCode(starterCode);
              setEditorKey((k) => k + 1);
            }}
            className="flex h-8 items-center gap-1 border-2 border-border px-2 font-mono text-[10px] uppercase tracking-widest text-muted hover:border-amber hover:text-amber"
            title="Reset to the starter code"
          >
            <RotateCcw className="h-3 w-3" aria-hidden /> Reset
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <CodeEditor
          key={editorKey}
          initialValue={code}
          onChange={setCode}
          label={`${kind} code editor`}
        />
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t-2 border-border p-3">
        <button
          type="button"
          disabled
          title="Running code arrives with the sandbox"
          className="inline-flex h-11 items-center gap-2 border-2 border-border px-4 font-mono text-xs font-bold uppercase tracking-widest text-muted disabled:cursor-not-allowed"
        >
          <Play className="h-4 w-4" aria-hidden /> Run · soon
        </button>
        {kind === 'quest' && (
          <button
            type="button"
            disabled
            title="Grading arrives with the grading runner"
            className="inline-flex h-11 items-center gap-2 border-2 border-border px-4 font-mono text-xs font-bold uppercase tracking-widest text-muted disabled:cursor-not-allowed"
          >
            <Send className="h-4 w-4" aria-hidden /> Submit · soon
          </button>
        )}
      </div>
    </section>
  );

  const checksPane = (
    <section
      aria-label={kind === 'quest' ? 'Preview and tests' : 'Preview'}
      className="h-full overflow-y-auto p-5"
    >
      <div className="flex flex-col items-center gap-3 border-2 border-dashed border-border p-6 text-center">
        <Smartphone className="h-8 w-8 text-muted" aria-hidden />
        <p className="text-sm font-bold">The phone preview is on its way</p>
        <p className="text-xs text-muted">
          Soon your code will compile for real and run right here.
          {kind === 'quest' &&
            ' Submitting runs the real tests and awards XP.'}{' '}
          Your draft is kept until then.
        </p>
      </div>
      {checks.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-2 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-muted">
            <ListChecks className="h-4 w-4" aria-hidden /> What the tests check
          </h3>
          <ul className="space-y-1.5">
            {checks.map((c) => (
              <li
                key={c}
                className="border-2 border-border bg-surface px-3 py-2 text-sm"
              >
                {c}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col">
      {desktop ? (
        <>
          {/* Desktop: three resizable panes */}
          <div className="min-h-0 flex-1">
            <ResizablePanelGroup orientation="horizontal" className="h-full">
              <ResizablePanel defaultSize="30%" minSize="20%">
                {instructionsPane}
              </ResizablePanel>
              <ResizableHandle className="w-1.5 bg-border hover:bg-cyan" />
              <ResizablePanel defaultSize="42%" minSize="30%">
                {editorPane}
              </ResizablePanel>
              <ResizableHandle className="w-1.5 bg-border hover:bg-cyan" />
              <ResizablePanel defaultSize="28%" minSize="20%">
                {checksPane}
              </ResizablePanel>
            </ResizablePanelGroup>
          </div>
        </>
      ) : (
        <>
          {/* Mobile / tablet: one pane at a time */}
          <div
            role="tablist"
            aria-label="Workspace panes"
            className="flex shrink-0 border-b-2 border-border"
          >
            {(
              [
                ['instructions', 'Instructions'],
                ['code', 'Code'],
                ['checks', kind === 'quest' ? 'Tests' : 'Preview'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`h-11 flex-1 font-mono text-xs font-bold uppercase tracking-widest ${
                  tab === id
                    ? 'bg-surface text-cyan [box-shadow:inset_0_-2px_0_var(--color-cyan)]'
                    : 'text-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1">
            {tab === 'instructions'
              ? instructionsPane
              : tab === 'code'
                ? editorPane
                : checksPane}
          </div>
        </>
      )}
    </div>
  );
}
