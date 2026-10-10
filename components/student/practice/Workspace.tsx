'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lightbulb,
  MessageCircleQuestion,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { recordAttempt, revealHint } from '@/app/actions/practice';
import type { CodeRunnerHandle } from '@/components/code-runner/CodeRunner';
import { Markdown } from '@/components/content/Markdown';
import { CodeView } from '@/components/student/topic/ExampleCard';
import {
  TutorPanel,
  type TutorHandle,
} from '@/components/student/tutor/TutorPanel';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/input';
import { Chip, Panel } from '@/components/ui/panel';
import { Notice } from '@/components/ui/states';
import {
  checkPassed,
  normalizeOutput,
  summarizeOutcome,
  type CheckOutcome,
} from '@/lib/code/check-result';
import { dailyAllowanceMessage } from '@/lib/ai/reset';
import { KIND_TEXT } from '@/lib/student/labels';
import { cn } from '@/lib/utils';

const CodeRunner = dynamic(
  () => import('@/components/code-runner/CodeRunner').then((m) => m.CodeRunner),
  {
    ssr: false,
    loading: () => (
      <div className="h-full min-h-[420px] animate-pulse bg-[#0a101d] motion-reduce:animate-none" />
    ),
  }
);

export type WorkspaceExercise = {
  id: string;
  kind: 'predict' | 'fix' | 'fill' | 'write' | 'build' | 'explain';
  title: string;
  prompt: string;
  starter_code: string;
  runtime: 'dart' | 'flutter';
  stdin: string;
  difficulty: number;
  origin: string;
};

type Explain = { explanation: string; hint: string } | { error: string } | null;

export function Workspace({
  classId,
  exercise,
  topic,
  lectureLabel,
  initiallyPassed,
  initialFailures,
  next,
  questionsLeft,
  isOwner,
}: {
  classId: string;
  exercise: WorkspaceExercise;
  topic: { id: string; title: string };
  lectureLabel: string;
  initiallyPassed: boolean;
  initialFailures: number;
  next: { id: string; title: string } | null;
  questionsLeft: number | null;
  isOwner: boolean;
}) {
  const runner = useRef<CodeRunnerHandle | null>(null);
  // The editor loads lazily; buttons outside it wait until it's there.
  const [runnerReady, setRunnerReady] = useState(false);
  const attachRunner = useCallback((h: CodeRunnerHandle | null) => {
    runner.current = h;
    setRunnerReady(h !== null);
  }, []);
  const tutor = useRef<TutorHandle | null>(null);
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  const [checking, setChecking] = useState(false);
  const [passed, setPassed] = useState(initiallyPassed);
  const [failures, setFailures] = useState(initialFailures);
  const [hints, setHints] = useState<string[]>([]);
  const [hintNote, setHintNote] = useState<string | null>(null);
  const [explain, setExplain] = useState<Explain>(null);
  const [explaining, setExplaining] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  // Predict + Explain-it
  const [answer, setAnswer] = useState('');
  const [actual, setActual] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    verdict: string;
    feedback: string;
  } | null>(null);

  const lastResult = () => (outcome ? summarizeOutcome(outcome) : null);
  const coding = exercise.kind !== 'predict' && exercise.kind !== 'explain';

  async function save(passedNow: boolean, code: string, summary: string) {
    if (isOwner) return;
    const r = await recordAttempt({
      exerciseId: exercise.id,
      passed: passedNow,
      code,
      summary,
    });
    setSaveNote(r.ok ? null : r.error);
  }

  async function check() {
    const h = runner.current;
    if (!h) return;
    setChecking(true);
    setExplain(null);
    setOutcome(null);
    const o = await h.runner.check(h.getCode(), exercise.id);
    setChecking(false);
    if (o.kind === 'cancelled') return;
    setOutcome(o);
    const ok = checkPassed(o);
    if (ok) setPassed(true);
    else setFailures((f) => f + 1);
    await save(ok, h.getCode(), summarizeOutcome(o));
  }

  async function checkPrediction() {
    const h = runner.current;
    if (!h || !answer.trim()) return;
    setChecking(true);
    const out = await h.runner.runAndCollect(exercise.starter_code);
    setChecking(false);
    if (out === null) {
      setOutcome({
        kind: 'error',
        message: "The program didn't run. Try again.",
      });
      return;
    }
    setActual(out);
    const ok = normalizeOutput(out) === normalizeOutput(answer);
    setOutcome({
      kind: 'done',
      passed: ok ? 1 : 0,
      total: 1,
      cases: [
        {
          name: 'Your prediction matches what the program printed',
          passed: ok,
          message: ok
            ? null
            : 'Compare your answer with the real output below.',
        },
      ],
      errors: [],
    });
    if (ok) setPassed(true);
    else setFailures((f) => f + 1);
    await save(
      ok,
      answer,
      ok ? 'Prediction right.' : `Predicted:\n${answer}\nActual:\n${out}`
    );
  }

  async function getFeedback() {
    if (answer.trim().length < 10) return;
    setChecking(true);
    setFeedback(null);
    const res = await fetch('/api/ai/feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ exerciseId: exercise.id, answer }),
    });
    const body = (await res.json().catch(() => null)) as {
      verdict?: string;
      feedback?: string;
      message?: string;
    } | null;
    setChecking(false);
    if (!res.ok || !body?.verdict) {
      setFeedback({
        verdict: 'error',
        feedback: body?.message ?? 'Feedback is not available right now.',
      });
      return;
    }
    setFeedback({ verdict: body.verdict, feedback: body.feedback ?? '' });
    if (body.verdict === 'good') setPassed(true);
  }

  async function nextHint() {
    setHintNote(null);
    const r = await revealHint(exercise.id, hints.length + 1);
    if (r.ok) setHints((h) => [...h, r.hint]);
    else setHintNote(r.error);
  }

  async function explainProblem() {
    if (!outcome) return;
    setExplaining(true);
    const res = await fetch('/api/ai/explain', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        courseId: classId,
        topicId: topic.id,
        code: runner.current?.getCode() ?? '',
        problem: summarizeOutcome(outcome),
      }),
    });
    const body = (await res.json().catch(() => null)) as {
      error?: string;
      explanation?: string;
      hint?: string;
      message?: string;
    } | null;
    setExplaining(false);
    setExplain(
      res.ok && body?.explanation
        ? { explanation: body.explanation, hint: body.hint ?? '' }
        : {
            error:
              body?.error === 'ai_daily'
                ? dailyAllowanceMessage()
                : (body?.message ?? 'No explanation right now. Try again.'),
          }
    );
  }

  const failedCase =
    outcome?.kind === 'done' ? outcome.cases.find((c) => !c.passed) : null;

  const taskPanel = (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone="ember">{KIND_TEXT[exercise.kind]}</Chip>
          {exercise.origin === 'teacher' && (
            <Chip tone="straw">From your teacher</Chip>
          )}
          {passed && (
            <Chip tone="temper">
              <Check className="size-3.5" aria-hidden="true" /> Passed
            </Chip>
          )}
        </div>
        <h1 className="mt-3 text-[clamp(34px,4vw,46px)] leading-[0.95]">
          {exercise.title}
        </h1>
      </div>
      <Markdown className="text-[15.5px]">{exercise.prompt}</Markdown>

      {(exercise.kind === 'predict' || exercise.kind === 'explain') && (
        <div className="space-y-3">
          {exercise.kind === 'explain' && (
            <CodeView code={exercise.starter_code} />
          )}
          <label htmlFor="answer" className="text-[14px] font-bold">
            {exercise.kind === 'predict'
              ? 'What will it print? One line per printed line.'
              : 'Your explanation'}
          </label>
          <Textarea
            id="answer"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className={exercise.kind === 'predict' ? 'font-mono' : ''}
            rows={exercise.kind === 'predict' ? 4 : 6}
          />
          {exercise.kind === 'predict' ? (
            <Button
              variant="heat"
              onClick={checkPrediction}
              pending={checking}
              disabled={!answer.trim() || !runnerReady}
            >
              Check my prediction
            </Button>
          ) : (
            <Button
              variant="heat"
              onClick={getFeedback}
              pending={checking}
              disabled={answer.trim().length < 10}
            >
              Get feedback
            </Button>
          )}
          {actual !== null && (
            <div>
              <p className="text-[13px] text-muted">What it actually printed</p>
              <pre className="mt-1 whitespace-pre-wrap rounded-[var(--radius-md)] border border-line bg-[#0a101d] p-3 font-mono text-[14px]">
                {actual || '(nothing)'}
              </pre>
            </div>
          )}
          {feedback && (
            <Notice
              tone={
                feedback.verdict === 'good'
                  ? 'success'
                  : feedback.verdict === 'error'
                    ? 'error'
                    : feedback.verdict === 'saved'
                      ? 'info'
                      : 'warn'
              }
            >
              <span className="font-bold">
                {feedback.verdict === 'good'
                  ? 'Nicely explained. '
                  : feedback.verdict === 'partly'
                    ? 'Getting there. '
                    : feedback.verdict === 'missing'
                      ? 'Not yet. '
                      : ''}
              </span>
              {feedback.feedback}
            </Notice>
          )}
        </div>
      )}

      <div className="space-y-2">
        {hints.map((h, i) => (
          <Panel key={i} tone="inset" className="p-3.5">
            <p className="text-[12.5px] text-straw">Hint {i + 1}</p>
            <Markdown className="mt-1 text-[14.5px]">{h}</Markdown>
          </Panel>
        ))}
        {hintNote && <Notice tone="info">{hintNote}</Notice>}
        {exercise.kind !== 'explain' && hints.length < 3 && (
          <Button variant="steel" size="sm" onClick={nextHint}>
            <Lightbulb aria-hidden="true" />{' '}
            {hints.length === 0 ? "I'm stuck: give me a hint" : 'A bigger hint'}
          </Button>
        )}
        {failures >= 2 && hints.length === 0 && (
          <p className="text-[13.5px] text-muted">
            Two tries without a pass: a hint is a good next step, not cheating.
          </p>
        )}
      </div>
    </div>
  );

  const results = outcome && (
    <div
      className={cn(
        'rounded-[var(--radius-lg)] border p-4',
        checkPassed(outcome)
          ? 'border-temper/50 bg-temper/8 motion-safe:animate-[temper_1.4s_var(--ease-forge)]'
          : 'border-line bg-surface'
      )}
      role="status"
      aria-live="polite"
    >
      {outcome.kind === 'done' ? (
        <>
          <p className="font-display text-[26px] font-extrabold leading-none">
            {checkPassed(outcome)
              ? 'Tempered. Every check passed.'
              : `${outcome.passed} of ${outcome.total} checks passed`}
          </p>
          <ul className="mt-3 space-y-2">
            {outcome.cases.map((c, i) => (
              <li key={i} className="flex gap-2.5 text-[14.5px]">
                {c.passed ? (
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-temper"
                    aria-label="Passed"
                  />
                ) : (
                  <X
                    className="mt-0.5 size-4 shrink-0 text-danger"
                    aria-label="Failed"
                  />
                )}
                <span>
                  {c.name}
                  {c.message && (
                    <span className="mt-0.5 block whitespace-pre-wrap text-[13.5px] text-muted">
                      {c.message}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {outcome.errors.length > 0 && (
            <p className="mt-3 text-[13.5px] text-[#ffd0d2]">
              Your program also threw: {outcome.errors[0]}
            </p>
          )}
        </>
      ) : outcome.kind === 'compile' ? (
        <>
          <p className="font-display text-[24px] font-extrabold leading-none">
            {outcome.inChecks
              ? 'Almost: names don’t match the task'
              : "It doesn't compile yet"}
          </p>
          <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-[var(--radius-md)] bg-[#0a101d] p-3 font-mono text-[13px] text-[#ffd0d2]">
            {outcome.message}
          </pre>
        </>
      ) : outcome.kind === 'timeout' ? (
        <p className="text-[15px]">
          The checks took too long. Look for a loop that never ends, then Check
          again.
        </p>
      ) : (
        <p className="text-[15px]">
          {'message' in outcome ? outcome.message : ''}
        </p>
      )}

      {checkPassed(outcome) ? (
        next && (
          <Link
            href={`/c/${classId}/x/${next.id}`}
            className="mt-4 inline-flex items-center gap-2 font-bold text-[#cfdcff] hover:underline"
          >
            Next: {next.title}{' '}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        )
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="steel"
            size="sm"
            onClick={explainProblem}
            pending={explaining}
          >
            <ShieldCheck aria-hidden="true" /> Explain this in plain English
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setTutorOpen(true);
              tutor.current?.ask(
                failedCase
                  ? `My check "${failedCase.name}" fails. What am I missing?`
                  : 'Why does my code fail?'
              );
            }}
          >
            <MessageCircleQuestion aria-hidden="true" /> Ask the tutor
          </Button>
        </div>
      )}
      {explain && (
        <div className="mt-3">
          {'error' in explain ? (
            <Notice tone="info">{explain.error}</Notice>
          ) : (
            <Panel tone="tutor" className="p-3.5 text-[14.5px]">
              <p>{explain.explanation}</p>
              {explain.hint && (
                <p className="mt-2 text-muted">Next step: {explain.hint}</p>
              )}
            </Panel>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col lg:h-[calc(100dvh-4rem)]">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-2.5 sm:px-6">
        <Link
          href={`/c/${classId}/t/${topic.id}?step=practice`}
          className="inline-flex items-center gap-1.5 rounded-md text-[14px] text-muted hover:text-text"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {topic.title}
          <span className="hidden text-faint sm:inline">({lectureLabel})</span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          {saveNote && (
            <span className="text-[13px] text-danger">{saveNote}</span>
          )}
          {isOwner && <Chip tone="straw">Preview: not recorded</Chip>}
          {coding && (
            <Button variant="heat" onClick={check} pending={checking}>
              <ShieldCheck aria-hidden="true" /> Check
            </Button>
          )}
          <Button
            variant="steel"
            className="3xl:hidden"
            onClick={() => setTutorOpen(true)}
          >
            <Sparkles aria-hidden="true" /> Tutor
          </Button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)] 3xl:grid-cols-[380px_minmax(0,1fr)_380px]">
        <div className="min-h-0 space-y-5 overflow-y-auto border-b border-line p-5 lg:border-b-0 lg:border-r">
          {taskPanel}
          {results}
        </div>
        <div
          className={cn(
            'min-h-[560px] lg:min-h-0',
            exercise.kind === 'explain' && 'hidden lg:block'
          )}
        >
          {exercise.kind === 'explain' ? (
            <div className="flex h-full items-center justify-center p-10 text-center text-[15px] text-muted">
              No code to run here: read the code on the left and explain it in
              your own words.
            </div>
          ) : (
            <CodeRunner
              initialCode={exercise.starter_code}
              readOnly={exercise.kind === 'predict'}
              intel={exercise.kind !== 'predict'}
              storageKey={coding ? `x:${exercise.id}` : undefined}
              handleRef={attachRunner}
              stdin={exercise.stdin ? exercise.stdin : null}
              runtime={exercise.runtime}
              globalShortcuts
              prewarm
              className="h-full"
            />
          )}
        </div>
        <div className="hidden min-h-0 border-l border-line p-3 3xl:block">
          <TutorPanel
            courseId={classId}
            exerciseId={exercise.id}
            getCode={() => runner.current?.getCode() ?? exercise.starter_code}
            getLastResult={lastResult}
            questionsLeft={questionsLeft}
            handleRef={tutor}
            className="h-full"
          />
        </div>
      </div>

      <Dialog
        open={tutorOpen}
        onClose={() => setTutorOpen(false)}
        title="Tutor"
        side="right"
        className="3xl:hidden"
      >
        <div className="h-[calc(100dvh-4rem)] p-3">
          {tutorOpen && (
            <TutorPanel
              courseId={classId}
              exerciseId={exercise.id}
              getCode={() => runner.current?.getCode() ?? exercise.starter_code}
              getLastResult={lastResult}
              questionsLeft={questionsLeft}
              handleRef={tutor}
              className="h-full"
            />
          )}
        </div>
      </Dialog>
    </div>
  );
}
