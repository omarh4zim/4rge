'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Footprints, Play, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chip, Panel } from '@/components/ui/panel';
import { Notice } from '@/components/ui/states';
import type { Predict, WalkStep } from '@/lib/student/queries';
import { cn } from '@/lib/utils';
import { SlideRefs } from './SlideRefs';
import { InlineCode } from '@/components/content/InlineCode';

const CodeRunner = dynamic(
  () => import('@/components/code-runner/CodeRunner').then((m) => m.CodeRunner),
  {
    ssr: false,
    loading: () => (
      <div className="h-[30rem] animate-pulse rounded-[var(--radius-md)] border border-line bg-surface motion-reduce:animate-none" />
    ),
  }
);

export type ExampleView = {
  id: string;
  title: string;
  code: string;
  runtime: 'dart' | 'flutter';
  origin: string;
  slides: number[];
  walkthrough: WalkStep[];
  predict: Predict | null;
  stdin: string;
  compile_ok: boolean | null;
  compile_error: string | null;
  original_code: string | null;
};

const ORIGIN: Record<string, string> = {
  slides: 'From the slides',
  class_code: 'From class',
  ai: 'Extra example',
};

/** Read-only code with line numbers; a walkthrough step highlights its lines. */
export function CodeView({
  code,
  highlight,
  className,
}: {
  code: string;
  highlight?: [number, number] | null;
  className?: string;
}) {
  const lines = code.replace(/\n$/, '').split('\n');
  return (
    <pre
      className={cn(
        'overflow-x-auto rounded-[var(--radius-md)] border border-line bg-[#0a101d] py-3 font-mono text-[14px] leading-[1.7]',
        className
      )}
    >
      {lines.map((line, i) => {
        const n = i + 1;
        const on = highlight && n >= highlight[0] && n <= highlight[1];
        return (
          <div
            key={i}
            className={cn(
              'flex px-3 transition-colors duration-200',
              on && 'bg-ember/12 shadow-[inset_3px_0_0_var(--color-ember)]',
              highlight && !on && 'opacity-55'
            )}
          >
            <span
              aria-hidden="true"
              className="mr-4 inline-block w-6 shrink-0 select-none text-right text-faint"
            >
              {n}
            </span>
            <span className="whitespace-pre">{line || ' '}</span>
          </div>
        );
      })}
    </pre>
  );
}

export function ExampleCard({
  example,
  slides,
  lectureLabel,
}: {
  example: ExampleView;
  slides: { number: number; text: string }[];
  lectureLabel: string;
}) {
  const [step, setStep] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const walk = example.walkthrough;
  const current = step !== null ? walk[step] : null;
  const fixNote = example.compile_error
    ?.split('\n')
    .find((l) => l.startsWith('Suggested fix:'))
    ?.replace('Suggested fix: ', '');
  const corrected =
    example.compile_ok === false &&
    example.original_code &&
    example.original_code !== example.code;

  return (
    <Panel className="@container overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 px-5 pb-3 pt-5">
        <h3 className="text-[26px]">{example.title}</h3>
        <Chip tone={example.origin === 'ai' ? 'tutor' : 'straw'}>
          {ORIGIN[example.origin] ?? 'Example'}
        </Chip>
        <Chip>
          {example.runtime === 'flutter' ? 'Flutter app' : 'Dart program'}
        </Chip>
      </div>
      <div className="px-5">
        <SlideRefs
          numbers={example.slides}
          slides={slides}
          lectureLabel={lectureLabel}
        />
      </div>

      {corrected && (
        <div className="px-5 pt-4">
          <Notice tone="warn">
            The version on the slide doesn&apos;t compile, so this one has a
            small fix{fixNote ? `: ${fixNote}` : '.'}{' '}
            <button
              type="button"
              className="font-bold underline underline-offset-2"
              onClick={() => setShowOriginal((s) => !s)}
            >
              {showOriginal
                ? 'Hide the slide version'
                : 'Show the slide version'}
            </button>
          </Notice>
          {showOriginal && (
            <CodeView
              code={example.original_code!}
              className="mt-3 opacity-80"
            />
          )}
        </div>
      )}

      <div className="p-5">
        {running ? (
          <div>
            <CodeRunner
              initialCode={example.code}
              compact
              autoRun
              stdin={example.stdin ? example.stdin : null}
              runtime={example.runtime}
            />
            <Button
              variant="ghost"
              size="sm"
              className="mt-2"
              onClick={() => setRunning(false)}
            >
              <X aria-hidden="true" /> Close the runner
            </Button>
          </div>
        ) : (
          <div className="grid gap-5 @4xl:grid-cols-[minmax(0,1fr)_minmax(300px,38%)] @4xl:items-start">
            <div className="min-w-0">
              <CodeView
                code={example.code}
                highlight={current ? [current.from, current.to] : null}
              />
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button variant="heat" onClick={() => setRunning(true)}>
                  <Play aria-hidden="true" /> Run it
                </Button>
                {walk.length > 0 &&
                  (step === null ? (
                    <Button variant="steel" onClick={() => setStep(0)}>
                      <Footprints aria-hidden="true" /> Walk me through it
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="steel"
                        size="icon"
                        aria-label="Previous step"
                        disabled={step === 0}
                        onClick={() => setStep(step - 1)}
                      >
                        <ChevronLeft aria-hidden="true" />
                      </Button>
                      <Button
                        variant="steel"
                        size="icon"
                        aria-label="Next step"
                        disabled={step === walk.length - 1}
                        onClick={() => setStep(step + 1)}
                      >
                        <ChevronRight aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" onClick={() => setStep(null)}>
                        Done
                      </Button>
                    </>
                  ))}
              </div>
            </div>
            {(example.predict || current) && (
              <div className="order-first space-y-4 @4xl:sticky @4xl:top-32 @4xl:order-none">
                {current && (
                  <div
                    className="rounded-[var(--radius-md)] border border-line bg-raised p-4"
                    aria-live="polite"
                  >
                    <p className="text-[13px] text-muted">
                      Step {step! + 1} of {walk.length}, line
                      {current.from === current.to
                        ? ` ${current.from}`
                        : `s ${current.from}–${current.to}`}
                    </p>
                    <p className="mt-1 text-[15.5px] leading-relaxed">
                      {current.text}
                    </p>
                  </div>
                )}
                {example.predict && (
                  <div className="rounded-[var(--radius-md)] border border-ember/30 bg-ember/6 p-4">
                    <p className="text-[13.5px] text-muted">
                      Before you run it
                    </p>
                    <p className="mt-1 text-[16px] font-bold">
                      <InlineCode text={example.predict.question} />
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {example.predict.choices.map((c, i) => {
                        const isAnswer =
                          picked !== null && i === example.predict!.answer;
                        const wrong = picked === i && !isAnswer;
                        return (
                          <button
                            key={i}
                            type="button"
                            aria-pressed={picked === i}
                            onClick={() => setPicked(i)}
                            className={cn(
                              // pre-line: an answer can be several printed lines.
                              'min-h-10 whitespace-pre-line rounded-[var(--radius-md)] border px-3.5 py-2 text-left font-mono text-[14px]',
                              isAnswer
                                ? 'border-temper/60 bg-temper/12'
                                : wrong
                                  ? 'border-danger/55 bg-danger/10'
                                  : 'border-line bg-[#0a101d] hover:border-line-strong'
                            )}
                          >
                            {c}
                          </button>
                        );
                      })}
                    </div>
                    {picked !== null && (
                      <p
                        role="status"
                        className="mt-3 text-[14.5px] text-muted"
                      >
                        <span
                          className={cn(
                            'font-bold',
                            picked === example.predict.answer
                              ? 'text-[#cfdcff]'
                              : 'text-[#ffd0d2]'
                          )}
                        >
                          {picked === example.predict.answer
                            ? 'You called it. '
                            : 'Not this time. '}
                        </span>
                        <InlineCode text={example.predict.why} /> Now run it and
                        see.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}
