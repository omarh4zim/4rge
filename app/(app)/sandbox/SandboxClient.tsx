'use client';

/**
 * /sandbox (doc 13 §3): CodeRunner + templates + snippets (save, list, fork,
 * share). Unsaved work survives a refresh through local draft storage.
 */

import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  FolderOpen,
  GitFork,
  Link2,
  Link2Off,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  CodeRunner,
  type CodeRunnerHandle,
} from '@/components/code-runner/CodeRunner';
import { Button } from '@/components/ui/button';
import {
  deleteSnippet,
  saveSnippet,
  shareSnippet,
  unshareSnippet,
  type SnippetSummary,
} from '@/app/actions/snippets';
import { clearDraft } from '@/lib/code/drafts';
import { TEMPLATES, templateById } from '@/lib/code/templates';

export type SandboxStart =
  | { kind: 'template'; templateId?: string }
  | { kind: 'snippet'; snippet: SnippetSummary & { code: string } }
  | { kind: 'fork'; slug: string; title: string; code: string };

type Current = {
  id: string | null;
  title: string;
  isPublic: boolean;
  shareSlug: string | null;
  forkedFromSlug: string | null;
};

/** Drafts are per account, so a shared classroom computer never shows one student's code to another. */
function draftKeyFor(userId: string, slot: string) {
  return `sandbox:${userId}:${slot}`;
}

function startState(
  start: SandboxStart,
  userId: string
): {
  current: Current;
  code: string;
  draftKey: string;
} {
  if (start.kind === 'snippet') {
    const s = start.snippet;
    return {
      current: {
        id: s.id,
        title: s.title,
        isPublic: s.is_public,
        shareSlug: s.share_slug,
        forkedFromSlug: null,
      },
      code: s.code,
      draftKey: draftKeyFor(userId, s.id),
    };
  }
  if (start.kind === 'fork') {
    return {
      current: {
        id: null,
        title: `${start.title} (fork)`.slice(0, 80),
        isPublic: false,
        shareSlug: null,
        forkedFromSlug: start.slug,
      },
      code: start.code,
      draftKey: draftKeyFor(userId, `fork:${start.slug}`),
    };
  }
  const t = templateById(start.templateId) ?? TEMPLATES[0];
  return {
    current: {
      id: null,
      title: t.name,
      isPublic: false,
      shareSlug: null,
      forkedFromSlug: null,
    },
    code: t.code,
    draftKey: draftKeyFor(userId, 'scratch'),
  };
}

const iconBtn =
  'flex h-11 w-11 shrink-0 items-center justify-center border-2 border-border text-muted hover:border-cyan hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan disabled:opacity-40';

export function SandboxClient({
  start,
  snippets: initialSnippets,
  listError,
  notice,
  userId,
}: {
  userId: string;
  start: SandboxStart;
  snippets: SnippetSummary[];
  listError: boolean;
  notice: string | null;
}) {
  const [initial] = useState(() => startState(start, userId));
  const [current, setCurrent] = useState<Current>(initial.current);
  const [seed, setSeed] = useState({
    code: initial.code,
    draftKey: initial.draftKey,
    generation: 0,
  });
  const [snippets, setSnippets] = useState(initialSnippets);
  const [pendingTemplate, setPendingTemplate] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(notice ? { kind: 'error', text: notice } : null);
  const [listOpen, setListOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, startTransition] = useTransition();
  const runner = useRef<CodeRunnerHandle>(null);
  // The code as last saved (null = never saved), to know whether there are unsaved changes.
  const savedCode = useRef<string | null>(
    start.kind === 'snippet' ? initial.code : null
  );
  const dirty = useRef(start.kind === 'fork');

  const shareUrl =
    current.isPublic && current.shareSlug ? `/s/${current.shareSlug}` : null;

  const upsertList = (s: SnippetSummary) =>
    setSnippets((list) => [s, ...list.filter((x) => x.id !== s.id)]);

  const afterSave = (s: SnippetSummary, code: string) => {
    const wasNew = current.id === null;
    setCurrent((c) => ({
      ...c,
      id: s.id,
      title: s.title,
      isPublic: s.is_public,
      shareSlug: s.share_slug,
      forkedFromSlug: null,
    }));
    upsertList(s);
    savedCode.current = code;
    dirty.current = false;
    // Saved: the local draft is no longer needed. A new snippet also gets its URL,
    // without a navigation, so the running app keeps going.
    clearDraft(seed.draftKey);
    if (wasNew)
      window.history.replaceState(null, '', `/sandbox?snippet=${s.id}`);
  };

  const save = () =>
    new Promise<SnippetSummary | null>((resolve) => {
      const code = runner.current?.getCode() ?? '';
      startTransition(async () => {
        const res = await saveSnippet({
          id: current.id,
          title: current.title,
          code,
          forkedFromSlug: current.forkedFromSlug,
        });
        if (!res.ok) {
          setMessage({ kind: 'error', text: res.error });
          return resolve(null);
        }
        afterSave(res.data, code);
        setMessage({ kind: 'ok', text: 'Saved.' });
        resolve(res.data);
      });
    });

  const share = async () => {
    const saved =
      current.id && !dirty.current ? { id: current.id } : await save();
    if (!saved) return;
    startTransition(async () => {
      const res = await shareSnippet(saved.id);
      if (!res.ok) return setMessage({ kind: 'error', text: res.error });
      setCurrent((c) => ({
        ...c,
        isPublic: true,
        shareSlug: res.data.share_slug,
      }));
      upsertList(res.data);
      setMessage({
        kind: 'ok',
        text: 'Shared. Anyone with the link can see and run this code.',
      });
    });
  };

  const unshare = () => {
    if (!current.id) return;
    const id = current.id;
    startTransition(async () => {
      const res = await unshareSnippet(id);
      if (!res.ok) return setMessage({ kind: 'error', text: res.error });
      setCurrent((c) => ({ ...c, isPublic: false }));
      upsertList(res.data);
      setMessage({
        kind: 'ok',
        text: 'Sharing stopped. The link no longer works.',
      });
    });
  };

  const remove = (s: SnippetSummary) => {
    if (!window.confirm(`Delete “${s.title}”? This can't be undone.`)) return;
    startTransition(async () => {
      const res = await deleteSnippet(s.id);
      if (!res.ok) return setMessage({ kind: 'error', text: res.error });
      setSnippets((list) => list.filter((x) => x.id !== s.id));
      clearDraft(draftKeyFor(userId, s.id));
      if (current.id === s.id) {
        setCurrent((c) => ({
          ...c,
          id: null,
          isPublic: false,
          shareSlug: null,
        }));
        savedCode.current = null;
        dirty.current = true;
        window.history.replaceState(null, '', '/sandbox');
      }
      setMessage({ kind: 'ok', text: 'Deleted.' });
    });
  };

  /** Save as copy: a new, unsaved buffer with the same code. */
  const duplicate = () => {
    const code = runner.current?.getCode() ?? seed.code;
    clearDraft(draftKeyFor(userId, 'scratch'));
    setCurrent({
      id: null,
      title: `${current.title} (copy)`.slice(0, 80),
      isPublic: false,
      shareSlug: null,
      forkedFromSlug: null,
    });
    setSeed((s) => ({
      code,
      draftKey: draftKeyFor(userId, 'scratch'),
      generation: s.generation + 1,
    }));
    window.history.replaceState(null, '', '/sandbox');
    savedCode.current = null;
    dirty.current = true;
    setMessage({ kind: 'ok', text: 'Copy created. Save it to keep it.' });
  };

  const applyTemplate = (id: string) => {
    const t = templateById(id);
    if (!t) return;
    clearDraft(draftKeyFor(userId, 'scratch'));
    setCurrent({
      id: null,
      title: t.name,
      isPublic: false,
      shareSlug: null,
      forkedFromSlug: null,
    });
    setSeed((s) => ({
      code: t.code,
      draftKey: draftKeyFor(userId, 'scratch'),
      generation: s.generation + 1,
    }));
    window.history.replaceState(null, '', '/sandbox');
    savedCode.current = null;
    dirty.current = false;
    setPendingTemplate(null);
  };

  const chooseTemplate = (id: string) => {
    if (dirty.current) setPendingTemplate(id);
    else applyTemplate(id);
  };

  const pending = pendingTemplate ? templateById(pendingTemplate) : null;

  return (
    <div className="relative flex h-[calc(100dvh-4rem)] flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b-2 border-border px-3 py-2">
        <h1 className="sr-only">Sandbox</h1>
        <label className="flex min-w-0 flex-1 basis-40 items-center">
          <span className="sr-only">Snippet name</span>
          <input
            value={current.title}
            onChange={(e) => {
              setCurrent((c) => ({ ...c, title: e.target.value }));
              dirty.current = true;
            }}
            maxLength={80}
            className="h-11 w-full min-w-0 border-2 border-border bg-surface px-3 font-mono text-sm font-bold text-text focus-visible:outline-2 focus-visible:outline-cyan"
          />
        </label>
        <Button
          variant="success"
          className="h-11"
          onClick={() => void save()}
          disabled={busy}
          title="Save to My snippets"
        >
          <Save aria-hidden /> Save
        </Button>
        {current.isPublic ? (
          <Button
            variant="outline"
            className="h-11"
            onClick={unshare}
            disabled={busy}
            title="Stop sharing"
          >
            <Link2Off aria-hidden /> Unshare
          </Button>
        ) : (
          <Button
            variant="outline"
            className="h-11"
            onClick={() => void share()}
            disabled={busy}
            title="Get a public link"
          >
            <Link2 aria-hidden /> Share
          </Button>
        )}
        {current.id && (
          <button
            type="button"
            className={iconBtn}
            onClick={duplicate}
            disabled={busy}
            aria-label="Save as a copy"
            title="Save as a copy"
          >
            <GitFork className="h-4 w-4" aria-hidden />
          </button>
        )}
        <button
          type="button"
          className={iconBtn}
          onClick={() => setListOpen((o) => !o)}
          aria-expanded={listOpen}
          aria-controls="my-snippets"
          aria-label="My snippets"
          title="My snippets"
        >
          <FolderOpen className="h-4 w-4" aria-hidden />
        </button>
        <select
          value=""
          onChange={(e) => chooseTemplate(e.target.value)}
          aria-label="Start from a template"
          className="h-11 w-full min-w-0 border-2 border-border bg-surface px-2 font-mono text-xs text-text focus-visible:outline-2 focus-visible:outline-cyan sm:w-56"
        >
          <option value="" disabled>
            New from template…
          </option>
          {TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}: {t.description}
            </option>
          ))}
        </select>
      </div>

      {(message || shareUrl || current.forkedFromSlug) && (
        <div
          role="status"
          className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b-2 border-border px-3 py-2 text-xs"
        >
          {current.forkedFromSlug && (
            <span className="text-muted">
              Forked from{' '}
              <Link
                className="text-cyan underline-offset-2 hover:underline"
                href={`/s/${current.forkedFromSlug}`}
              >
                a shared snippet
              </Link>
              . Save to keep your copy.
            </span>
          )}
          {shareUrl && (
            <span className="flex min-w-0 items-center gap-2">
              <span className="text-muted">Share link:</span>
              <a
                href={shareUrl}
                target="_blank"
                rel="noreferrer"
                className="truncate font-mono text-cyan"
                data-testid="share-url"
              >
                {shareUrl}
              </a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      new URL(shareUrl, window.location.origin).href
                    );
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  } catch {
                    setMessage({
                      kind: 'error',
                      text: "Couldn't copy. Select the link and copy it by hand.",
                    });
                  }
                }}
                className="flex h-8 items-center gap-1 border-2 border-border px-2 font-mono text-[10px] uppercase tracking-widest hover:border-cyan hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
              >
                {copied ? (
                  <Check className="h-3 w-3" aria-hidden />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden />
                )}
                {copied ? 'Copied' : 'Copy link'}
              </button>
            </span>
          )}
          {message && (
            <span
              className={`ml-auto ${message.kind === 'error' ? 'text-danger' : 'text-green'}`}
            >
              {message.text}
            </span>
          )}
        </div>
      )}

      {pending && (
        <div
          role="alertdialog"
          aria-labelledby="replace-title"
          className="flex shrink-0 flex-wrap items-center gap-3 border-b-2 border-amber bg-amber/10 px-3 py-2 text-sm"
        >
          <span id="replace-title">
            Replace your current code with the <strong>{pending.name}</strong>{' '}
            template? Unsaved changes will be lost.
          </span>
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => applyTemplate(pending.id)}
              className="h-11 border-2 border-amber bg-amber px-4 font-mono text-xs font-bold uppercase tracking-widest text-black press-down focus-visible:outline-2 focus-visible:outline-cyan"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => setPendingTemplate(null)}
              className="h-11 border-2 border-border px-4 font-mono text-xs font-bold uppercase tracking-widest text-text focus-visible:outline-2 focus-visible:outline-cyan"
            >
              Keep my code
            </button>
          </div>
        </div>
      )}

      <CodeRunner
        key={`${seed.draftKey}-${seed.generation}`}
        handleRef={runner}
        initialCode={seed.code}
        storageKey={seed.draftKey}
        globalShortcuts
        prewarm
        onChange={(c) => {
          dirty.current =
            savedCode.current === null
              ? c !== seed.code || start.kind === 'fork'
              : c !== savedCode.current;
        }}
        className="min-h-0 flex-1"
      />

      {listOpen && (
        <aside
          id="my-snippets"
          aria-label="My snippets"
          className="absolute inset-y-0 right-0 z-30 flex w-full max-w-sm flex-col border-l-2 border-border bg-bg [box-shadow:-6px_0_0_var(--color-border)]"
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b-2 border-border px-3">
            <h2 className="font-mono text-xs font-bold uppercase tracking-widest">
              My snippets
            </h2>
            <button
              type="button"
              className={iconBtn}
              onClick={() => setListOpen(false)}
              aria-label="Close My snippets"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {listError ? (
              <p role="alert" className="text-sm text-danger">
                Couldn&apos;t load your snippets. Refresh to try again.
              </p>
            ) : snippets.length === 0 ? (
              <div className="border-2 border-dashed border-border p-6 text-center text-sm text-muted">
                Nothing saved yet. Press{' '}
                <strong className="text-text">Save</strong> to keep what you
                build here.
              </div>
            ) : (
              <ul className="space-y-2">
                {snippets.map((s) => (
                  <li
                    key={s.id}
                    className={`flex items-center gap-2 border-2 bg-surface p-2 ${
                      s.id === current.id ? 'border-cyan' : 'border-border'
                    }`}
                  >
                    <a
                      href={`/sandbox?snippet=${s.id}`}
                      className="min-w-0 flex-1 focus-visible:outline-2 focus-visible:outline-cyan"
                    >
                      <span className="block truncate text-sm font-bold">
                        {s.title}
                      </span>
                      <span className="block font-mono text-[10px] text-muted">
                        <time dateTime={s.updated_at} suppressHydrationWarning>
                          {new Date(s.updated_at).toLocaleString()}
                        </time>
                        {s.is_public && (
                          <span className="ml-2 text-cyan">· shared</span>
                        )}
                      </span>
                    </a>
                    <button
                      type="button"
                      className={iconBtn}
                      onClick={() => remove(s)}
                      disabled={busy}
                      aria-label={`Delete ${s.title}`}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
