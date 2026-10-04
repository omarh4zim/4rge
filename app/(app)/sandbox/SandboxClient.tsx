'use client';

/**
 * /sandbox (doc 13 §3): CodeRunner + templates. Unsaved work survives a refresh
 * through local draft storage.
 */

import { useRef, useState } from 'react';
import { CodeRunner } from '@/components/code-runner/CodeRunner';
import { clearDraft } from '@/lib/code/drafts';
import { TEMPLATES, templateById, type Template } from '@/lib/code/templates';

const SCRATCH_KEY = 'sandbox:scratch';

export function SandboxClient({
  initialTemplateId,
}: {
  initialTemplateId?: string;
}) {
  const [template, setTemplate] = useState<Template>(
    templateById(initialTemplateId) ?? TEMPLATES[0]
  );
  const [generation, setGeneration] = useState(0);
  const [pending, setPending] = useState<Template | null>(null);
  const dirty = useRef(false);

  const applyTemplate = (t: Template) => {
    clearDraft(SCRATCH_KEY);
    dirty.current = false;
    setTemplate(t);
    setGeneration((g) => g + 1);
    setPending(null);
  };

  const chooseTemplate = (id: string) => {
    const t = templateById(id);
    if (!t) return;
    if (dirty.current) setPending(t);
    else applyTemplate(t);
  };

  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b-2 border-border px-3 py-2">
        <h1 className="mr-2 font-mono text-sm font-black uppercase tracking-widest">
          Sandbox
        </h1>
        <label className="flex min-w-0 flex-1 items-center gap-2 font-mono text-xs text-muted sm:flex-none">
          <span className="hidden sm:inline">Template</span>
          <select
            value=""
            onChange={(e) => chooseTemplate(e.target.value)}
            aria-label="Start from a template"
            className="h-11 w-full min-w-0 border-2 border-border bg-surface px-2 font-mono text-xs text-text focus-visible:outline-2 focus-visible:outline-cyan sm:w-72"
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
        </label>
      </div>

      {pending && (
        <div
          role="alertdialog"
          aria-labelledby="replace-title"
          className="flex shrink-0 flex-wrap items-center gap-3 border-b-2 border-amber bg-amber/10 px-3 py-2 text-sm"
        >
          <span id="replace-title">
            Replace your current code with the <strong>{pending.name}</strong>{' '}
            template? Your changes will be lost.
          </span>
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => applyTemplate(pending)}
              className="h-11 border-2 border-amber bg-amber px-4 font-mono text-xs font-bold uppercase tracking-widest text-black press-down focus-visible:outline-2 focus-visible:outline-cyan"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => setPending(null)}
              className="h-11 border-2 border-border px-4 font-mono text-xs font-bold uppercase tracking-widest text-text focus-visible:outline-2 focus-visible:outline-cyan"
            >
              Keep my code
            </button>
          </div>
        </div>
      )}

      <CodeRunner
        key={`${template.id}-${generation}`}
        initialCode={template.code}
        storageKey={SCRATCH_KEY}
        globalShortcuts
        onChange={(c) => {
          dirty.current = c !== template.code;
        }}
        className="min-h-0 flex-1"
      />
    </div>
  );
}
