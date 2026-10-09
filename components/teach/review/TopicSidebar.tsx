'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Loader2,
  Plus,
  TriangleAlert,
} from 'lucide-react';
import { addTopic, reorderTopics } from '@/app/actions/teach';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type SidebarTopic = {
  id: string;
  title: string;
  status: 'draft' | 'published';
  genStatus: string;
  hasProblems: boolean;
};

/**
 * The lecture's topics in order. Drag to reorder (or use the arrows, which
 * also work from the keyboard); the dot says Draft (straw) or Published (blue).
 */
export function TopicSidebar({
  classId,
  lectureId,
  topics: initial,
  selectedId,
}: {
  classId: string;
  lectureId: string;
  topics: SidebarTopic[];
  selectedId: string | null;
}) {
  const router = useRouter();
  const [topics, setTopics] = useState(initial);
  const [dragging, setDragging] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Keep in sync when the server sends a new list (after saves).
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setTopics(initial);
  }

  function persist(next: SidebarTopic[]) {
    setTopics(next);
    start(async () => {
      const r = await reorderTopics(
        lectureId,
        next.map((t) => t.id)
      );
      if (!r.ok) setError(r.error);
      router.refresh();
    });
  }

  function move(id: string, by: number) {
    const i = topics.findIndex((t) => t.id === id);
    const j = i + by;
    if (j < 0 || j >= topics.length) return;
    const next = topics.slice();
    [next[i], next[j]] = [next[j], next[i]];
    persist(next);
  }

  return (
    <nav aria-label="Topics in this lecture" className="space-y-2">
      <p className="px-1 text-[13px] text-muted">Topics, in teaching order</p>
      <ol className="space-y-1.5">
        {topics.map((t, i) => (
          <li
            key={t.id}
            draggable
            onDragStart={() => setDragging(t.id)}
            onDragEnd={() => setDragging(null)}
            onDragOver={(e) => {
              e.preventDefault();
              if (!dragging || dragging === t.id) return;
              const from = topics.findIndex((x) => x.id === dragging);
              const next = topics.slice();
              const [m] = next.splice(from, 1);
              next.splice(i, 0, m);
              setTopics(next);
            }}
            onDrop={() => persist(topics)}
            className={cn(
              'group flex items-center gap-1 rounded-[var(--radius-md)] border transition-colors',
              t.id === selectedId
                ? 'border-ember/50 bg-ember/8'
                : 'border-transparent hover:bg-raised',
              dragging === t.id && 'opacity-50'
            )}
          >
            <GripVertical
              className="ml-1 size-4 shrink-0 cursor-grab text-faint"
              aria-hidden="true"
            />
            <Link
              href={`/teach/${classId}/lectures/${lectureId}?topic=${t.id}`}
              aria-current={t.id === selectedId ? 'page' : undefined}
              className="flex min-w-0 flex-1 items-center gap-2.5 py-2.5 pr-1 text-[14.5px]"
            >
              <span
                className={cn(
                  'size-2.5 shrink-0 rounded-full',
                  t.status === 'published'
                    ? 'bg-temper shadow-[0_0_8px_rgb(94_139_255/0.8)]'
                    : 'bg-straw/80'
                )}
                aria-label={t.status === 'published' ? 'Published' : 'Draft'}
                role="img"
              />
              <span className="min-w-0 flex-1 truncate">{t.title}</span>
              {t.genStatus === 'generating' && (
                <Loader2
                  className="size-3.5 animate-spin text-ember"
                  aria-label="Writing"
                />
              )}
              {t.genStatus === 'failed' && (
                <TriangleAlert
                  className="size-3.5 text-danger"
                  aria-label="Failed"
                />
              )}
              {t.hasProblems && t.genStatus !== 'failed' && (
                <TriangleAlert
                  className="size-3.5 text-straw"
                  aria-label="Needs a look"
                />
              )}
            </Link>
            <span className="flex flex-col opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
              <button
                type="button"
                aria-label={`Move ${t.title} up`}
                onClick={() => move(t.id, -1)}
                disabled={i === 0 || pending}
                className="rounded p-0.5 text-muted hover:text-text disabled:opacity-30"
              >
                <ChevronUp className="size-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Move ${t.title} down`}
                onClick={() => move(t.id, 1)}
                disabled={i === topics.length - 1 || pending}
                className="rounded p-0.5 text-muted hover:text-text disabled:opacity-30"
              >
                <ChevronDown className="size-3.5" />
              </button>
            </span>
          </li>
        ))}
      </ol>
      {error && <p className="px-1 text-[13px] text-danger">{error}</p>}
      {adding ? (
        <form
          className="space-y-2 pt-1"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await addTopic(lectureId, newTitle);
              if (!r.ok) return setError(r.error);
              setAdding(false);
              setNewTitle('');
              router.push(
                `/teach/${classId}/lectures/${lectureId}?topic=${r.data}`
              );
              router.refresh();
            });
          }}
        >
          <label htmlFor="new-topic" className="sr-only">
            New topic title
          </label>
          <Input
            id="new-topic"
            autoFocus
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Topic title"
          />
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex w-full items-center gap-2 rounded-[var(--radius-md)] px-3 py-2.5 text-[14px] font-bold text-muted hover:bg-raised hover:text-text"
        >
          <Plus className="size-4" aria-hidden="true" /> Add a topic
        </button>
      )}
    </nav>
  );
}
