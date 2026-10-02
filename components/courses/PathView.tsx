import Link from 'next/link';
import { Check, Lock, Clock, ArrowRight } from 'lucide-react';
import type { CoursePath, PathNode } from '@/lib/courses/path';
import { itemHref } from '@/lib/courses/load';
import { ItemKindIcon, KIND_LABEL } from './ItemKindIcon';

const dateFmt = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
});
const dateTimeFmt = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

function stateText(node: PathNode): string {
  if (node.state === 'done') return 'Done';
  if (node.overdue)
    return `Overdue, was due ${dateTimeFmt.format(new Date(node.due_at!))}`;
  if (node.due_at) return `Due ${dateTimeFmt.format(new Date(node.due_at))}`;
  if (node.state === 'next') return 'Up next';
  return '';
}

function Node({ node, slug }: { node: PathNode; slug: string }) {
  const tone =
    node.state === 'done'
      ? 'border-green/60 bg-green/5'
      : node.state === 'next'
        ? 'border-cyan bg-cyan/10 [box-shadow:var(--shadow-brutal-cyan)]'
        : node.overdue
          ? 'border-danger/70'
          : 'border-border';
  const status = stateText(node);
  return (
    <li>
      <Link
        href={itemHref(slug, node.id)}
        aria-current={node.state === 'next' ? 'step' : undefined}
        className={`group flex min-h-14 items-center gap-3 border-2 bg-surface px-3 py-2 transition-colors hover:border-cyan focus-visible:outline-2 focus-visible:outline-cyan ${tone}`}
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 ${
            node.state === 'done'
              ? 'border-green bg-green text-black'
              : 'border-border bg-bg text-muted'
          }`}
        >
          {node.state === 'done' ? (
            <Check className="h-4 w-4" aria-hidden />
          ) : (
            <ItemKindIcon kind={node.kind} />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-text">
            {node.title}
          </span>
          <span className="flex flex-wrap items-center gap-x-2 font-mono text-[10px] uppercase tracking-widest text-muted">
            <span>{KIND_LABEL[node.kind] ?? node.kind}</span>
            {node.xp > 0 && <span className="text-amber">+{node.xp} XP</span>}
            {status && (
              <span
                className={
                  node.state === 'done'
                    ? 'text-green'
                    : node.overdue
                      ? 'text-danger'
                      : node.due_at
                        ? 'text-amber'
                        : 'text-cyan'
                }
              >
                {node.due_at && node.state !== 'done' && (
                  <Clock className="mr-1 inline h-3 w-3" aria-hidden />
                )}
                {status}
              </span>
            )}
          </span>
        </span>
        <ArrowRight
          className="h-4 w-4 shrink-0 text-muted group-hover:text-cyan"
          aria-hidden
        />
      </Link>
    </li>
  );
}

export function PathView({ path, slug }: { path: CoursePath; slug: string }) {
  if (path.sections.length === 0) {
    return (
      <p className="border-2 border-dashed border-border p-8 text-center text-sm text-muted">
        Nothing here yet. Your teacher hasn&apos;t published any content.
      </p>
    );
  }
  return (
    <ol className="space-y-8">
      {path.sections.map((s, i) => (
        <li key={s.id} aria-labelledby={`section-${s.id}`}>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h3
              id={`section-${s.id}`}
              className="text-base font-black uppercase tracking-wide text-text"
            >
              <span className="mr-2 font-mono text-xs text-muted">
                {String(i + 1).padStart(2, '0')}
              </span>
              {s.title}
            </h3>
          </div>
          {s.description && (
            <p className="mb-3 text-sm text-muted">{s.description}</p>
          )}
          {s.locked ? (
            <p className="flex items-center gap-2 border-2 border-dashed border-border bg-bg px-4 py-3 text-sm text-muted">
              <Lock className="h-4 w-4 shrink-0" aria-hidden />
              {s.releaseAt
                ? `Opens ${dateFmt.format(new Date(s.releaseAt))}`
                : 'Not open yet'}
            </p>
          ) : s.items.length === 0 ? (
            <p className="border-2 border-dashed border-border px-4 py-3 text-sm text-muted">
              No items in this module yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {s.items.map((node) => (
                <Node key={node.id} node={node} slug={slug} />
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}
