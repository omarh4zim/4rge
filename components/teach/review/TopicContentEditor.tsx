'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Eye, PencilLine, Plus, Trash2 } from 'lucide-react';
import { updateTopic } from '@/app/actions/teach';
import { Markdown } from '@/components/content/Markdown';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Panel } from '@/components/ui/panel';
import { Notice } from '@/components/ui/states';
import type { QuickCheck, TopicSection } from '@/lib/student/queries';

function slidesText(n: number[]) {
  return n.join(', ');
}
function parseSlides(s: string) {
  return [
    ...new Set(
      s
        .split(/[^\d]+/)
        .filter(Boolean)
        .map(Number)
    ),
  ]
    .filter((n) => n > 0)
    .slice(0, 40);
}

/** Understand sections and quick checks, edited like a document. */
export function TopicContentEditor({
  topicId,
  sections: initialSections,
  checks: initialChecks,
}: {
  topicId: string;
  sections: TopicSection[];
  checks: QuickCheck[];
}) {
  const router = useRouter();
  const [sections, setSections] = useState(initialSections);
  const [checks, setChecks] = useState(initialChecks);
  const [preview, setPreview] = useState<Record<number, boolean>>({});
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [pending, start] = useTransition();

  const edit =
    <T,>(fn: (x: T) => T) =>
    (x: T) => {
      setDirty(true);
      setMessage(null);
      return fn(x);
    };

  function save() {
    start(async () => {
      const r = await updateTopic({ topicId, sections, checks });
      setMessage(
        r.ok
          ? { tone: 'success', text: 'Saved.' }
          : { tone: 'error', text: r.error }
      );
      if (r.ok) {
        setDirty(false);
        router.refresh();
      }
    });
  }

  return (
    <section aria-labelledby="understand-edit" className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h3 id="understand-edit" className="text-[30px]">
          Understand
        </h3>
        <span className="text-[13.5px] text-muted">
          Markdown: **bold**, `code`, lists, ```dart blocks.
        </span>
        <div className="ml-auto flex items-center gap-2">
          {message && (
            <span
              className={
                message.tone === 'error'
                  ? 'text-[13.5px] text-danger'
                  : 'text-[13.5px] text-temper'
              }
            >
              {message.text}
            </span>
          )}
          <Button
            variant={dirty ? 'heat' : 'steel'}
            onClick={save}
            pending={pending}
            disabled={!dirty}
          >
            Save changes
          </Button>
        </div>
      </div>

      {sections.map((s, i) => (
        <Panel key={i} className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor={`sec-h-${i}`}>
              Section heading
            </label>
            <Input
              id={`sec-h-${i}`}
              value={s.heading}
              onChange={(e) =>
                setSections(
                  edit((all: TopicSection[]) =>
                    all.map((x, j) =>
                      j === i ? { ...x, heading: e.target.value } : x
                    )
                  )(sections)
                )
              }
              className="h-11 flex-1 basis-64 font-display text-[22px] font-extrabold"
            />
            <label htmlFor={`sec-s-${i}`} className="text-[13px] text-muted">
              Slides
            </label>
            <Input
              id={`sec-s-${i}`}
              defaultValue={slidesText(s.slides)}
              onBlur={(e) =>
                setSections(
                  edit((all: TopicSection[]) =>
                    all.map((x, j) =>
                      j === i
                        ? { ...x, slides: parseSlides(e.target.value) }
                        : x
                    )
                  )(sections)
                )
              }
              className="h-11 w-28"
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={preview[i] ? 'Edit section' : 'Preview section'}
              onClick={() => setPreview((p) => ({ ...p, [i]: !p[i] }))}
            >
              {preview[i] ? (
                <PencilLine aria-hidden="true" />
              ) : (
                <Eye aria-hidden="true" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete section"
              onClick={() =>
                setSections(
                  edit((all: TopicSection[]) => all.filter((_, j) => j !== i))(
                    sections
                  )
                )
              }
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
          {preview[i] ? (
            <Markdown className="rounded-[var(--radius-md)] border border-line p-4">
              {s.body}
            </Markdown>
          ) : (
            <>
              <label className="sr-only" htmlFor={`sec-b-${i}`}>
                Section text
              </label>
              <Textarea
                id={`sec-b-${i}`}
                value={s.body}
                rows={Math.min(16, Math.max(4, s.body.split('\n').length + 1))}
                onChange={(e) =>
                  setSections(
                    edit((all: TopicSection[]) =>
                      all.map((x, j) =>
                        j === i ? { ...x, body: e.target.value } : x
                      )
                    )(sections)
                  )
                }
              />
            </>
          )}
        </Panel>
      ))}
      <Button
        variant="ghost"
        onClick={() =>
          setSections(
            edit((all: TopicSection[]) => [
              ...all,
              {
                heading: 'New section',
                body: 'Explain the idea here.',
                slides: [],
              },
            ])(sections)
          )
        }
      >
        <Plus aria-hidden="true" /> Add a section
      </Button>

      <div className="pt-4">
        <h4 className="text-[24px]">Check yourself</h4>
        <p className="text-[14px] text-muted">
          Exam-style multiple choice. Mark the right answer.
        </p>
        <div className="mt-3 space-y-3">
          {checks.map((c, i) => (
            <Panel key={i} className="space-y-2 p-4">
              <div className="flex gap-2">
                <label className="sr-only" htmlFor={`chk-q-${i}`}>
                  Question
                </label>
                <Input
                  id={`chk-q-${i}`}
                  value={c.question}
                  onChange={(e) =>
                    setChecks(
                      edit((all: QuickCheck[]) =>
                        all.map((x, j) =>
                          j === i ? { ...x, question: e.target.value } : x
                        )
                      )(checks)
                    )
                  }
                  className="flex-1 font-bold"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Delete question"
                  onClick={() =>
                    setChecks(
                      edit((all: QuickCheck[]) =>
                        all.filter((_, j) => j !== i)
                      )(checks)
                    )
                  }
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
              <fieldset className="space-y-1.5">
                <legend className="sr-only">Choices</legend>
                {c.choices.map((choice, k) => (
                  <div key={k} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`chk-${i}`}
                      aria-label={`Choice ${k + 1} is the right answer`}
                      checked={c.answer === k}
                      onChange={() =>
                        setChecks(
                          edit((all: QuickCheck[]) =>
                            all.map((x, j) =>
                              j === i ? { ...x, answer: k } : x
                            )
                          )(checks)
                        )
                      }
                      className="size-4 accent-[var(--color-temper)]"
                    />
                    <Input
                      aria-label={`Choice ${k + 1}`}
                      value={choice}
                      onChange={(e) =>
                        setChecks(
                          edit((all: QuickCheck[]) =>
                            all.map((x, j) =>
                              j === i
                                ? {
                                    ...x,
                                    choices: x.choices.map((y, m) =>
                                      m === k ? e.target.value : y
                                    ),
                                  }
                                : x
                            )
                          )(checks)
                        )
                      }
                      className="h-9 flex-1 font-mono text-[14px]"
                    />
                  </div>
                ))}
              </fieldset>
              <label className="sr-only" htmlFor={`chk-w-${i}`}>
                Why
              </label>
              <Input
                id={`chk-w-${i}`}
                value={c.why}
                placeholder="Why the answer is right"
                onChange={(e) =>
                  setChecks(
                    edit((all: QuickCheck[]) =>
                      all.map((x, j) =>
                        j === i ? { ...x, why: e.target.value } : x
                      )
                    )(checks)
                  )
                }
                className="h-9 text-[14px]"
              />
            </Panel>
          ))}
          {checks.length < 6 && (
            <Button
              variant="ghost"
              onClick={() =>
                setChecks(
                  edit((all: QuickCheck[]) => [
                    ...all,
                    {
                      question: 'New question',
                      choices: ['A', 'B', 'C'],
                      answer: 0,
                      why: '',
                    },
                  ])(checks)
                )
              }
            >
              <Plus aria-hidden="true" /> Add a question
            </Button>
          )}
        </div>
      </div>
      {dirty && (
        <Notice tone="warn">You have unsaved changes in Understand.</Notice>
      )}
    </section>
  );
}
