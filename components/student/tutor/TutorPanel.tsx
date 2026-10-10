'use client';

import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ArrowUp, Sparkles } from 'lucide-react';
import { Markdown } from '@/components/content/Markdown';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/states';
import { dailyAllowanceMessage } from '@/lib/ai/reset';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

type Msg = { role: 'user' | 'assistant'; content: string };

export type TutorHandle = { ask(question: string): void };

const STARTERS_TOPIC = [
  'Explain this topic more simply',
  'Give me a different example',
  'What should I practise first?',
];
const STARTERS_EXERCISE = [
  "I'm stuck. Where do I start?",
  'What does my error mean?',
  'Am I on the right track?',
];

/**
 * The tutor: grounded in this class's slides, sees the code on screen and the
 * last Check, gives hints, never the answer (docs/00-vision.md §5).
 */
export function TutorPanel({
  courseId,
  topicId = null,
  exerciseId = null,
  getCode,
  getLastResult,
  questionsLeft,
  handleRef,
  focus = null,
  nudge = null,
  className,
}: {
  courseId: string;
  topicId?: string | null;
  exerciseId?: string | null;
  getCode?: () => string;
  getLastResult?: () => string | null;
  questionsLeft: number | null;
  handleRef?: React.Ref<TutorHandle>;
  /** The section the student is reading; the tutor offers questions about it. */
  focus?: string | null;
  /** After two missed quick questions: the question behind "Go over it with me". */
  nudge?: string | null;
  className?: string;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  // Questions left today; null means the owner previewing (no limit).
  const [left, setLeft] = useState<string>(
    questionsLeft === null ? 'unlimited' : String(questionsLeft)
  );
  const [notice, setNotice] = useState<string | null>(null);
  // No answer yet after a few seconds: the free AI is queueing (per-minute
  // limit), so say so instead of leaving bare dots.
  const [slow, setSlow] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  // This student's earlier thread for this topic/exercise (RLS: own rows only).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let q = createClient()
        .from('tutor_messages')
        .select('role, content')
        .eq('course_id', courseId)
        .order('created_at', { ascending: true })
        .limit(40);
      q = exerciseId
        ? q.eq('exercise_id', exerciseId)
        : topicId
          ? q.eq('topic_id', topicId).is('exercise_id', null)
          : q;
      const { data } = await q;
      if (!cancelled) {
        // Earlier thread first, then anything asked while it loaded.
        setMessages((m) => [...((data ?? []) as Msg[]), ...m]);
        setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [courseId, topicId, exerciseId]);

  useEffect(() => {
    scroller.current?.scrollTo({
      top: scroller.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages]);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    setNotice(null);
    setDraft('');
    setBusy(true);
    setSlow(false);
    const slowTimer = setTimeout(() => setSlow(true), 8000);
    setMessages((m) => [
      ...m,
      { role: 'user', content: text },
      { role: 'assistant', content: '' },
    ]);
    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          courseId,
          topicId,
          exerciseId,
          message: text,
          code: getCode?.() ?? null,
          lastResult: getLastResult?.() ?? null,
        }),
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
          message?: string;
        } | null;
        setMessages((m) => m.slice(0, -2));
        setDraft(text);
        if (body?.error === 'quota') setLeft('0');
        setNotice(
          body?.error === 'ai_daily'
            ? dailyAllowanceMessage()
            : (body?.message ??
                "The tutor couldn't answer right now. Try again.")
        );
        return;
      }
      setLeft(res.headers.get('X-Questions-Left') ?? left);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        clearTimeout(slowTimer);
        setSlow(false);
        const chunk = decoder.decode(value, { stream: true });
        setMessages((m) => {
          const copy = m.slice();
          copy[copy.length - 1] = {
            role: 'assistant',
            content: copy[copy.length - 1].content + chunk,
          };
          return copy;
        });
      }
    } catch {
      setNotice('Connection lost. Check your internet and ask again.');
    } finally {
      clearTimeout(slowTimer);
      setSlow(false);
      setBusy(false);
    }
  }

  useImperativeHandle(handleRef, () => ({ ask }));

  const starters = exerciseId ? STARTERS_EXERCISE : STARTERS_TOPIC;
  return (
    <section
      aria-label="Tutor"
      className={cn(
        'flex min-h-0 flex-col rounded-[var(--radius-lg)] border border-tutor/30 bg-[linear-gradient(180deg,rgb(165_124_240/0.07),var(--color-surface)_40%)]',
        className
      )}
    >
      <header className="flex items-center gap-2.5 border-b border-tutor/20 px-4 py-3">
        <Sparkles className="size-4 text-tutor" aria-hidden="true" />
        <h2 className="font-display text-[22px] font-extrabold leading-none">
          Tutor
        </h2>
        <p className="ml-auto text-[12.5px] text-muted">
          {left === 'unlimited'
            ? 'Preview: unlimited'
            : `${left} questions left today`}
        </p>
      </header>

      <div
        ref={scroller}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4"
        aria-live="polite"
      >
        {loaded && messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-[14.5px] text-muted">
              Ask anything about this {exerciseId ? 'exercise' : 'topic'}. I use
              your class&apos;s slides
              {exerciseId ? ' and I can see your code' : ''}. I won&apos;t write
              your solution; I&apos;ll help you find it.
            </p>
            <div className="flex flex-col items-start gap-2">
              {starters.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => ask(s)}
                  className="rounded-full border border-tutor/35 bg-tutor/8 px-3.5 py-2 text-left text-[14px] hover:border-tutor/70"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) =>
          m.role === 'user' ? (
            <div
              key={i}
              className="ml-auto max-w-[88%] whitespace-pre-wrap rounded-[16px_16px_4px_16px] bg-raised px-3.5 py-2.5 text-[15px]"
            >
              {m.content}
            </div>
          ) : (
            <div
              key={i}
              className="max-w-full rounded-[16px_16px_16px_4px] border border-tutor/30 bg-tutor/6 px-3.5 py-2.5"
            >
              {m.content ? (
                <Markdown className="text-[15px] [&_pre]:text-[13px]">
                  {m.content}
                </Markdown>
              ) : (
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span
                    className="inline-flex gap-1"
                    aria-label="The tutor is thinking"
                  >
                    <span className="size-1.5 animate-bounce rounded-full bg-tutor [animation-delay:-0.2s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-tutor [animation-delay:-0.1s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-tutor" />
                  </span>
                  {slow && (
                    <span className="text-[13.5px] text-muted">
                      Lots of questions right now. Your answer is on its way…
                    </span>
                  )}
                </span>
              )}
            </div>
          )
        )}
      </div>

      {focus && !exerciseId && (
        <div className="border-t border-tutor/20 px-3 pb-1 pt-2.5">
          {nudge && (
            <div className="mb-2.5 rounded-[var(--radius-md)] border border-ember/35 bg-ember/8 p-2.5">
              <p className="text-[13px]">
                Two questions missed. Want to go over it together?
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => ask(nudge)}
                className="mt-2 min-h-9 rounded-full border border-ember/45 bg-ember/12 px-3 py-1.5 text-[13px] font-bold hover:border-ember/80 disabled:opacity-50"
              >
                Go over it with me
              </button>
            </div>
          )}
          <p className="truncate px-1 text-[12.5px] text-muted">
            You&apos;re on <span className="font-bold text-text">{focus}</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[
              [
                'Say it more simply',
                `Explain "${focus}" more simply, with a small example.`,
              ],
              [
                'Quiz me on it',
                `Ask me one exam-style question about "${focus}", then check my answer.`,
              ],
            ].map(([label, q]) => (
              <button
                key={label}
                type="button"
                disabled={busy}
                onClick={() => ask(q)}
                className="min-h-9 rounded-full border border-tutor/35 bg-tutor/8 px-3 py-1.5 text-[13px] hover:border-tutor/70 disabled:opacity-50"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      {notice && (
        <div className="px-4 pb-2">
          <Notice tone="warn">{notice}</Notice>
        </div>
      )}
      <form
        className="flex items-end gap-2 border-t border-tutor/20 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(draft);
        }}
      >
        <label
          htmlFor={`tutor-${exerciseId ?? topicId ?? courseId}`}
          className="sr-only"
        >
          Ask the tutor
        </label>
        <textarea
          id={`tutor-${exerciseId ?? topicId ?? courseId}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void ask(draft);
            }
          }}
          rows={Math.min(5, Math.max(1, draft.split('\n').length))}
          maxLength={2000}
          aria-describedby={`tutor-privacy-${exerciseId ?? topicId ?? courseId}`}
          placeholder="Ask about this…"
          className="min-h-11 flex-1 resize-none rounded-[var(--radius-md)] border border-line bg-[#0a101d] px-3 py-2.5 text-[15px] focus:border-tutor/60 focus:outline-none"
        />
        <Button
          type="submit"
          variant="steel"
          size="icon-lg"
          aria-label="Send"
          pending={busy}
          disabled={!draft.trim()}
        >
          {!busy && <ArrowUp aria-hidden="true" />}
        </Button>
      </form>
      <p
        id={`tutor-privacy-${exerciseId ?? topicId ?? courseId}`}
        className="px-3 pb-3 text-[12.5px] text-muted"
      >
        Don&apos;t share personal details: the tutor runs on Google&apos;s free
        Gemini service, which may use messages to improve its products.
      </p>
    </section>
  );
}
