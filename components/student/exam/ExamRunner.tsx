'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { recordExamAttempt } from '@/app/actions/exams';
import type { CodeRunnerHandle } from '@/components/code-runner/CodeRunner';
import { Markdown } from '@/components/content/Markdown';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { Panel } from '@/components/ui/panel';
import { Notice } from '@/components/ui/states';
import { checkPassed, normalizeOutput } from '@/lib/code/check-result';
import { KIND_TEXT } from '@/lib/student/labels';

const CodeRunner = dynamic(
  () => import('@/components/code-runner/CodeRunner').then((m) => m.CodeRunner),
  {
    ssr: false,
    loading: () => (
      <div className="h-[480px] animate-pulse bg-[#0a101d] motion-reduce:animate-none" />
    ),
  }
);

export type ExamQuestion = {
  id: string;
  topicId: string;
  topicTitle: string;
  lectureLabel: string;
  kind: 'predict' | 'fix' | 'fill' | 'write' | 'build';
  title: string;
  prompt: string;
  starterCode: string;
  runtime: 'dart' | 'flutter';
  stdin: string;
};

type Result = {
  exercise_id: string;
  topic_id: string;
  passed: boolean;
  skipped?: boolean;
};

/**
 * Exam prep: exam-style questions one at a time, answers checked by running
 * them, no hints or tutor until the end, then weak spots with links back.
 */
export function ExamRunner({
  classId,
  examId,
  title,
  examDate,
  lectures,
  questions,
  isOwner,
}: {
  classId: string;
  examId: string;
  title: string;
  examDate: string | null;
  lectures: string[];
  questions: ExamQuestion[];
  isOwner: boolean;
}) {
  const [stage, setStage] = useState<'intro' | 'run' | 'done'>('intro');
  const [i, setI] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const runner = useRef<CodeRunnerHandle | null>(null);
  const q = questions[i];

  async function finish(all: Result[]) {
    setStage('done');
    if (isOwner) return;
    const r = await recordExamAttempt(examId, all);
    if (!r.ok) setNote(r.error);
  }

  function advance(result: Result) {
    const all = [...results, result];
    setResults(all);
    setAnswer('');
    if (i + 1 >= questions.length) void finish(all);
    else setI(i + 1);
  }

  async function submit() {
    const h = runner.current;
    if (!h) return;
    setBusy(true);
    let passed = false;
    if (q.kind === 'predict') {
      const out = await h.runner.runAndCollect(q.starterCode);
      passed = out !== null && normalizeOutput(out) === normalizeOutput(answer);
    } else {
      const o = await h.runner.check(h.getCode(), q.id);
      passed = checkPassed(o);
    }
    setBusy(false);
    advance({ exercise_id: q.id, topic_id: q.topicId, passed });
  }

  if (stage === 'intro')
    return (
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          <p className="text-[15px] text-muted">
            Exam prep
            {examDate
              ? `, exam on ${new Date(examDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`
              : ''}
          </p>
          <h1 className="mt-1 text-[clamp(52px,8vw,92px)] leading-[0.9]">
            Get ready for {title}
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">
            {questions.length} questions from {lectures.join(', ')}, like the
            ones on the exam. No hints and no tutor until you finish. At the end
            you&apos;ll see which topics to go back to.
          </p>
          <Button
            variant="heat"
            size="lg"
            className="mt-8"
            onClick={() => setStage('run')}
          >
            Start
          </Button>
        </div>
        <Panel className="h-fit p-5 text-[14.5px] text-muted">
          Your answers are checked by running your code, the same way as in
          practice. Your teacher sees the class&apos;s results, not a grade.
        </Panel>
      </div>
    );

  if (stage === 'done') {
    const correct = results.filter((r) => r.passed).length;
    const weak = new Map<
      string,
      { title: string; lecture: string; missed: number }
    >();
    for (const r of results) {
      if (r.passed) continue;
      const qq = questions.find((x) => x.id === r.exercise_id)!;
      const w = weak.get(r.topic_id) ?? {
        title: qq.topicTitle,
        lecture: qq.lectureLabel,
        missed: 0,
      };
      w.missed++;
      weak.set(r.topic_id, w);
    }
    return (
      <div className="mt-8">
        <p className="text-[15px] text-muted">{title} practice</p>
        <h1 className="mt-1 text-[clamp(52px,8vw,92px)] leading-[0.9]">
          {correct} of {results.length} right
        </h1>
        {note && (
          <Notice tone="error" className="mt-4">
            {note}
          </Notice>
        )}
        {weak.size === 0 ? (
          <p className="mt-5 text-[18px] text-[#cfdcff]">
            Every question passed. You&apos;re ready for this part of the exam.
          </p>
        ) : (
          <>
            <h2 className="mt-10 text-[34px]">Go back to these topics</h2>
            <ul className="mt-4 space-y-3">
              {[...weak.entries()]
                .sort((a, b) => b[1].missed - a[1].missed)
                .map(([id, w]) => (
                  <li key={id}>
                    <Link
                      href={`/c/${classId}/t/${id}`}
                      className="group flex items-center gap-4 rounded-[var(--radius-lg)] border border-ember/35 bg-ember/6 p-4 hover:border-ember/70"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] text-muted">
                          {w.lecture}
                        </span>
                        <span className="block font-display text-[24px] font-extrabold leading-tight">
                          {w.title}
                        </span>
                      </span>
                      <span className="text-[14px] text-muted">
                        missed {w.missed}
                      </span>
                      <ArrowRight
                        className="size-5 text-ember transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
            </ul>
          </>
        )}
        <ol className="mt-10 flex flex-wrap gap-2" aria-label="Your answers">
          {results.map((r, k) => (
            <li
              key={k}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] ${r.passed ? 'border-temper/50 text-[#cfdcff]' : 'border-danger/50 text-[#ffd0d2]'}`}
            >
              {r.passed ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : (
                <X className="size-3.5" aria-hidden="true" />
              )}
              Question {k + 1}
              {r.skipped ? ' (skipped)' : ''}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="flex items-center gap-4">
        <p className="text-[14px] font-bold">
          Question {i + 1} of {questions.length}
        </p>
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"
          aria-hidden="true"
        >
          <div
            className="h-full bg-ember transition-[width] duration-500"
            style={{ width: `${(i / questions.length) * 100}%` }}
          />
        </div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <div className="space-y-4">
          <p className="text-[13px] text-muted">
            {KIND_TEXT[q.kind]}, {q.lectureLabel}
          </p>
          <h2 className="text-[34px] leading-[0.95]">{q.title}</h2>
          <Markdown className="text-[15.5px]">{q.prompt}</Markdown>
          {q.kind === 'predict' && (
            <>
              <label htmlFor="exam-answer" className="text-[14px] font-bold">
                What will it print?
              </label>
              <Textarea
                id="exam-answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                className="font-mono"
                rows={4}
              />
            </>
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              variant="heat"
              onClick={submit}
              pending={busy}
              disabled={q.kind === 'predict' && !answer.trim()}
            >
              {i + 1 === questions.length
                ? 'Submit and finish'
                : 'Submit answer'}
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() =>
                advance({
                  exercise_id: q.id,
                  topic_id: q.topicId,
                  passed: false,
                  skipped: true,
                })
              }
            >
              Skip
            </Button>
          </div>
        </div>
        <div className="h-[560px] overflow-hidden rounded-[var(--radius-lg)] border border-line">
          <CodeRunner
            key={q.id}
            initialCode={q.starterCode}
            readOnly={q.kind === 'predict'}
            intel={q.kind !== 'predict'}
            stdin={q.stdin ? q.stdin : null}
            runtime={q.runtime}
            handleRef={runner}
            className="h-full"
          />
        </div>
      </div>
    </div>
  );
}
