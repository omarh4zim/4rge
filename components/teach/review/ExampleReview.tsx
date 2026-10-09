'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, PencilLine, Trash2 } from 'lucide-react';
import { deleteExample, updateExample } from '@/app/actions/teach';
import {
  CodeView,
  type ExampleView,
} from '@/components/student/topic/ExampleCard';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Chip, Panel } from '@/components/ui/panel';
import { Notice } from '@/components/ui/states';

const ORIGIN: Record<string, string> = {
  slides: 'From your slides',
  class_code: 'From your class code',
  ai: 'Written by 4RGE',
};

/** One example: the slide check result (and fix), editable code, delete. */
export function ExampleReview({ example }: { example: ExampleView }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(example.title);
  const [code, setCode] = useState(example.code);
  const [stdin, setStdin] = useState(example.stdin);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const errors = (example.compile_error ?? '')
    .split('\n')
    .filter(
      (l) =>
        l && !l.startsWith('Suggested fix:') && !l.startsWith('No automatic')
    );
  const fix = (example.compile_error ?? '')
    .split('\n')
    .find((l) => l.startsWith('Suggested fix:'))
    ?.replace('Suggested fix: ', '');

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error ?? 'Not saved.');
      else {
        setError(null);
        setEditing(false);
        router.refresh();
      }
    });

  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 px-4 pt-4">
        <h4 className="text-[22px]">{example.title}</h4>
        <Chip tone={example.origin === 'ai' ? 'tutor' : 'straw'}>
          {ORIGIN[example.origin] ?? example.origin}
        </Chip>
        {example.slides.length > 0 && (
          <Chip>Slides {example.slides.join(', ')}</Chip>
        )}
        {example.compile_ok === true && (
          <Chip tone="temper">
            <Check className="size-3.5" aria-hidden="true" /> Compiles
          </Chip>
        )}
        {example.compile_ok === false && (
          <Chip tone="danger">Slide version doesn&apos;t compile</Chip>
        )}
        <span className="ml-auto flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setEditing((e) => !e)}
          >
            <PencilLine aria-hidden="true" /> {editing ? 'Cancel' : 'Edit'}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete example ${example.title}`}
            onClick={() => {
              if (confirm('Delete this example?'))
                act(() => deleteExample(example.id));
            }}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </span>
      </div>

      {example.compile_ok === false && (
        <div className="space-y-3 px-4 pt-3">
          <Notice tone="error">
            <span className="font-bold">
              The code on your slide doesn&apos;t compile.
            </span>{' '}
            {errors.slice(0, 2).join(' ')}
          </Notice>
          {example.original_code && example.original_code !== example.code ? (
            <>
              <p className="text-[14px] text-muted">
                {fix
                  ? `Suggested fix: ${fix}`
                  : 'A fixed version is shown below.'}{' '}
                Students see the fixed version with a note; keep it, or edit the
                code yourself.
              </p>
              <details>
                <summary className="cursor-pointer text-[13.5px] font-bold text-muted hover:text-text">
                  Show the slide version
                </summary>
                <CodeView
                  code={example.original_code}
                  className="mt-2 opacity-80"
                />
              </details>
              <Button
                variant="temper"
                size="sm"
                pending={pending}
                onClick={() =>
                  act(() =>
                    updateExample({ exampleId: example.id, acceptFix: true })
                  )
                }
              >
                <Check aria-hidden="true" /> Keep the fix
              </Button>
            </>
          ) : (
            <p className="text-[14px] text-muted">
              No automatic fix was found. Edit the code so it compiles.
            </p>
          )}
        </div>
      )}

      <div className="p-4">
        {editing ? (
          <div className="space-y-3">
            <label className="sr-only" htmlFor={`ex-t-${example.id}`}>
              Title
            </label>
            <Input
              id={`ex-t-${example.id}`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <label className="sr-only" htmlFor={`ex-c-${example.id}`}>
              Code
            </label>
            <Textarea
              id={`ex-c-${example.id}`}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              rows={Math.min(30, code.split('\n').length + 2)}
              className="font-mono text-[13.5px]"
              spellCheck={false}
            />
            <label
              htmlFor={`ex-i-${example.id}`}
              className="text-[13px] text-muted"
            >
              Sample input for stdin (one line per answer)
            </label>
            <Textarea
              id={`ex-i-${example.id}`}
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              rows={2}
              className="font-mono text-[13.5px]"
            />
            <Button
              variant="heat"
              pending={pending}
              onClick={() =>
                act(() =>
                  updateExample({ exampleId: example.id, title, code, stdin })
                )
              }
            >
              Save example
            </Button>
          </div>
        ) : (
          <CodeView code={example.code} />
        )}
        {example.walkthrough.length > 0 && !editing && (
          <details className="mt-3">
            <summary className="cursor-pointer text-[13.5px] font-bold text-muted hover:text-text">
              Walkthrough ({example.walkthrough.length} steps)
            </summary>
            <ol className="mt-2 space-y-1.5 text-[14px]">
              {example.walkthrough.map((s, i) => (
                <li key={i}>
                  <span className="text-faint">
                    Lines {s.from}–{s.to}:{' '}
                  </span>
                  {s.text}
                </li>
              ))}
            </ol>
          </details>
        )}
        {error && <p className="mt-2 text-[13.5px] text-danger">{error}</p>}
      </div>
    </Panel>
  );
}
