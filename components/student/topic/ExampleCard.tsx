'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Footprints,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chip, Panel } from '@/components/ui/panel';
import { Notice } from '@/components/ui/states';
import type { Predict, WalkStep } from '@/lib/student/queries';
import { cn } from '@/lib/utils';
import { SlideRefs } from './SlideRefs';
import { InlineCode } from '@/components/content/InlineCode';
import { useReading } from './Reading';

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
  asStep = false,
}: {
  example: ExampleView;
  slides: { number: number; text: string }[];
  lectureLabel: string;
  /** The example is a step of the lesson: its title is the step heading. */
  asStep?: boolean;
}) {
  const { ask } = useReading();
  const [step, setStep] = useState<number | null>(null);
  // Predict first (PRIMM): a choice, or 'unsure' for "Not sure".
  const [picked, setPicked] = useState<number | 'unsure' | null>(null);
  const [running, setRunning] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const walk = example.walkthrough;
  const current = step !== null ? walk[step] : null;
  const predict = example.predict;
  const mustPredict = predict !== null && picked === null;
  const fixNote = example.compile_error
    ?.split('\n')
    .find((l) => l.startsWith('Suggested fix:'))
    ?.replace('Suggested fix: ', '');
  const corrected =
    example.compile_ok === false &&
    example.original_code &&
    example.original_code !== example.code;

  function explainLines(from: number, to: number) {
    const lines = example.code
      .split('\n')
      .slice(from - 1, to)
      .join('\n')
      .slice(0, 800);
    const which = from === to ? `line ${from}` : `lines ${from} to ${to}`;
    ask(
      `In the example "${example.title}", explain ${which} in simple words:\n` +
        '```dart\n' +
        lines +
        '\n```'
    );
  }

  const Title = asStep ? 'h2' : 'h3';
  return (
    <Panel className="@container overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 px-5 pb-3 pt-5">
        <Title
          tabIndex={asStep ? -1 : undefined}
          data-step-heading={asStep ? '' : undefined}
          className={cn(
            'outline-none',
            asStep ? 'text-[30px] leading-none' : 'text-[26px]'
          )}
        >
          {example.title}
        </Title>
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
              onClick={() => setShowOriginal((v) => !v)}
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
            <p className="mt-3 rounded-[var(--radius-md)] border border-line bg-raised p-3.5 text-[14.5px]">
              <span className="font-bold">Your turn: </span>
              change one value in the code, guess what will change, then press
              Run again. Nothing can break.
            </p>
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
                <Button
                  variant={mustPredict ? 'steel' : 'heat'}
                  disabled={mustPredict}
                  aria-describedby={
                    mustPredict ? `predict-first-${example.id}` : undefined
                  }
                  onClick={() => setRunning(true)}
                >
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
                        aria-label="Previous line step"
                        disabled={step === 0}
                        onClick={() => setStep(step - 1)}
                      >
                        <ChevronLeft aria-hidden="true" />
                      </Button>
                      <Button
                        variant="steel"
                        size="icon"
                        aria-label="Next line step"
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
              {mustPredict && (
                <p
                  id={`predict-first-${example.id}`}
                  className="mt-2 text-[13.5px] text-muted"
                >
                  Answer the question first, or tap Not sure.
                </p>
              )}
            </div>
            {(predict || current) && (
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
                    <button
                      type="button"
                      onClick={() => explainLines(current.from, current.to)}
                      className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-tutor/35 bg-tutor/8 px-3 text-[13px] font-bold text-[#e5d8ff] hover:border-tutor/70"
                    >
                      <Sparkles
                        className="size-3.5 text-tutor"
                        aria-hidden="true"
                      />
                      Explain these lines
                    </button>
                  </div>
                )}
                {predict && (
                  <div className="rounded-[var(--radius-md)] border border-ember/30 bg-ember/6 p-4">
                    <p className="text-[13.5px] text-muted">
                      Before you run it
                    </p>
                    <p className="mt-1 text-[16px] font-bold">
                      <InlineCode text={predict.question} />
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {predict.choices.map((c, i) => {
                        const isAnswer =
                          picked !== null && i === predict.answer;
                        const wrong = picked === i && !isAnswer;
                        return (
                          <button
                            key={i}
                            type="button"
                            aria-pressed={picked === i}
                            onClick={() => setPicked(i)}
                            className={cn(
                              // pre-line: an answer can be several printed lines.
                              'min-h-11 whitespace-pre-line rounded-[var(--radius-md)] border px-3.5 py-2 text-left font-mono text-[14px]',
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
                    {picked === null && (
                      <button
                        type="button"
                        onClick={() => setPicked('unsure')}
                        className="mt-2 min-h-11 px-1 text-[14px] text-muted underline-offset-4 hover:text-text hover:underline"
                      >
                        Not sure
                      </button>
                    )}
                    {picked !== null && (
                      <p
                        role="status"
                        className="mt-3 text-[14.5px] text-muted"
                      >
                        <span
                          className={cn(
                            'font-bold',
                            picked === predict.answer
                              ? 'text-[#cfdcff]'
                              : picked === 'unsure'
                                ? 'text-text'
                                : 'text-[#ffd0d2]'
                          )}
                        >
                          {picked === predict.answer
                            ? 'You called it. '
                            : picked === 'unsure'
                              ? 'The answer is marked. '
                              : 'Not this time. '}
                        </span>
                        <InlineCode text={predict.why} /> Now run it and see.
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
