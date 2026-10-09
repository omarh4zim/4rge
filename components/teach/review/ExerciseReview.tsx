'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ChevronDown, ShieldCheck, Trash2 } from 'lucide-react';
import {
  deleteExercise,
  loadExerciseForReview,
  markVerified,
  saveExercise,
} from '@/app/actions/teach';
import type { Runner } from '@/components/code-runner/runner';
import { Markdown } from '@/components/content/Markdown';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Chip, Panel } from '@/components/ui/panel';
import { Notice } from '@/components/ui/states';
import {
  checkPassed,
  normalizeOutput,
  summarizeOutcome,
} from '@/lib/code/check-result';
import { KIND_TEXT } from '@/lib/student/labels';

export type ReviewExercise = {
  id: string;
  kind: 'predict' | 'fix' | 'fill' | 'write' | 'build' | 'explain';
  title: string;
  prompt: string;
  starter_code: string;
  runtime: 'dart' | 'flutter';
  difficulty: number;
  origin: string;
  stdin: string;
  verified: boolean;
};

type Secret = { solution: string; checkCode: string; hints: string[] };

/**
 * One exercise, collapsed by default. Opening it loads the solution, checks
 * and hints (owner only). "Verify" runs the reference solution against its
 * own checks in a hidden browser runner: nothing is trusted unverified.
 */
export function ExerciseReview({
  exercise,
  runner,
}: {
  exercise: ReviewExercise;
  runner: Runner;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [secret, setSecret] = useState<Secret | null>(null);
  const [form, setForm] = useState({
    title: exercise.title,
    prompt: exercise.prompt,
    starter: exercise.starter_code,
    stdin: exercise.stdin,
    difficulty: exercise.difficulty,
  });
  const [message, setMessage] = useState<{
    tone: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [pending, start] = useTransition();
  const coded = exercise.kind !== 'explain' && exercise.kind !== 'predict';

  async function toggle() {
    if (!open && !secret) {
      const r = await loadExerciseForReview(exercise.id);
      if (r.ok)
        setSecret({
          solution: r.data.solution,
          checkCode: r.data.checkCode,
          hints: [...r.data.hints, '', '', ''].slice(0, 3),
        });
      else setMessage({ tone: 'error', text: r.error });
    }
    setOpen((o) => !o);
  }

  async function save(): Promise<boolean> {
    if (!secret) return false;
    const r = await saveExercise({
      exerciseId: exercise.id,
      title: form.title,
      prompt: form.prompt,
      starterCode: form.starter,
      stdin: form.stdin,
      difficulty: form.difficulty,
      solution: secret.solution,
      checkCode: secret.checkCode,
      hints: secret.hints.map((h) => h.trim()).filter(Boolean),
    });
    if (!r.ok) setMessage({ tone: 'error', text: r.error });
    return r.ok;
  }

  async function verify() {
    if (!secret) return;
    setVerifying(true);
    setMessage({
      tone: 'info',
      text: 'Running your reference solution against its checks…',
    });
    if (!(await save())) return setVerifying(false);
    let ok = false;
    let detail = '';
    if (exercise.kind === 'predict') {
      const out = await runner.runAndCollect(form.starter);
      ok =
        out !== null &&
        normalizeOutput(out) === normalizeOutput(secret.solution);
      detail = ok ? '' : `The program printed:\n${out ?? '(it did not run)'}`;
      if (!ok && out !== null) setSecret({ ...secret, solution: out });
    } else {
      const o = await runner.check(secret.solution, exercise.id);
      ok = checkPassed(o);
      detail = ok ? '' : summarizeOutcome(o);
    }
    await markVerified(exercise.id, ok);
    setVerifying(false);
    setMessage(
      ok
        ? {
            tone: 'success',
            text: 'Verified: the solution passes every check.',
          }
        : {
            tone: 'error',
            text:
              exercise.kind === 'predict'
                ? `${detail}\nThe expected output above now shows the real output. Save to keep it.`
                : `Not verified. ${detail}`,
          }
    );
    router.refresh();
  }

  const set =
    (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({
        ...f,
        [k]: k === 'difficulty' ? Number(e.target.value) : e.target.value,
      }));

  return (
    <Panel className="overflow-hidden">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full flex-wrap items-center gap-2 p-4 text-left hover:bg-raised/40"
      >
        <span className="text-[13px] text-muted">
          {KIND_TEXT[exercise.kind]}
        </span>
        {exercise.origin === 'teacher' && (
          <Chip tone="straw">Your exercise</Chip>
        )}
        {exercise.kind !== 'explain' &&
          (exercise.verified ? (
            <Chip tone="temper">
              <ShieldCheck className="size-3.5" aria-hidden="true" /> Verified
            </Chip>
          ) : (
            <Chip tone="danger">Not verified</Chip>
          ))}
        <span className="w-full font-display text-[22px] font-extrabold leading-tight sm:w-auto sm:flex-1">
          {exercise.title}
        </span>
        <ChevronDown
          className={`size-5 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && secret && (
        <div className="space-y-4 border-t border-line p-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
            <Field label="Title" htmlFor={`x-t-${exercise.id}`}>
              <Input
                id={`x-t-${exercise.id}`}
                value={form.title}
                onChange={set('title')}
              />
            </Field>
            <Field label="Difficulty (1–3)" htmlFor={`x-d-${exercise.id}`}>
              <Input
                id={`x-d-${exercise.id}`}
                type="number"
                min={1}
                max={3}
                value={form.difficulty}
                onChange={set('difficulty')}
              />
            </Field>
          </div>
          <Field
            label="Task (Markdown). Name every class, function, button label and hint text the checks use."
            htmlFor={`x-p-${exercise.id}`}
          >
            <Textarea
              id={`x-p-${exercise.id}`}
              value={form.prompt}
              onChange={set('prompt')}
              rows={6}
            />
          </Field>
          <details>
            <summary className="cursor-pointer text-[13.5px] font-bold text-muted">
              Preview the task
            </summary>
            <Markdown className="mt-2 rounded-[var(--radius-md)] border border-line p-3 text-[15px]">
              {form.prompt}
            </Markdown>
          </details>
          <Field
            label={
              exercise.kind === 'predict'
                ? 'Program students read'
                : exercise.kind === 'explain'
                  ? 'Code to explain'
                  : 'Starter code'
            }
            htmlFor={`x-s-${exercise.id}`}
          >
            <Textarea
              id={`x-s-${exercise.id}`}
              value={form.starter}
              onChange={set('starter')}
              rows={Math.min(24, form.starter.split('\n').length + 2)}
              className="font-mono text-[13.5px]"
              spellCheck={false}
            />
          </Field>
          <Field
            label={
              exercise.kind === 'predict'
                ? 'Expected output (as printed in the browser)'
                : exercise.kind === 'explain'
                  ? 'Model explanation (used to judge, never shown)'
                  : 'Reference solution (never shown to students)'
            }
            htmlFor={`x-sol-${exercise.id}`}
          >
            <Textarea
              id={`x-sol-${exercise.id}`}
              value={secret.solution}
              onChange={(e) =>
                setSecret({ ...secret, solution: e.target.value })
              }
              rows={Math.min(30, secret.solution.split('\n').length + 2)}
              className={
                exercise.kind === 'explain' ? '' : 'font-mono text-[13.5px]'
              }
              spellCheck={false}
            />
          </Field>
          {coded && (
            <Field
              label="Checks (Dart; see the check API in the docs)"
              htmlFor={`x-c-${exercise.id}`}
              hint="void fourgeChecks(FourgeT t) { t.check('…', () { … }); }"
            >
              <Textarea
                id={`x-c-${exercise.id}`}
                value={secret.checkCode}
                onChange={(e) =>
                  setSecret({ ...secret, checkCode: e.target.value })
                }
                rows={Math.min(30, secret.checkCode.split('\n').length + 2)}
                className="font-mono text-[13.5px]"
                spellCheck={false}
              />
            </Field>
          )}
          {exercise.kind !== 'explain' && (
            <fieldset className="space-y-2">
              <legend className="text-[14px] font-bold">
                Hint ladder (a nudge, the idea and slide, the shape of the code)
              </legend>
              {secret.hints.map((h, i) => (
                <Input
                  key={i}
                  aria-label={`Hint ${i + 1}`}
                  value={h}
                  onChange={(e) =>
                    setSecret({
                      ...secret,
                      hints: secret.hints.map((x, j) =>
                        j === i ? e.target.value : x
                      ),
                    })
                  }
                  placeholder={`Hint ${i + 1}`}
                />
              ))}
            </fieldset>
          )}
          <Field
            label="Sample input for stdin (optional)"
            htmlFor={`x-i-${exercise.id}`}
          >
            <Textarea
              id={`x-i-${exercise.id}`}
              value={form.stdin}
              onChange={set('stdin')}
              rows={2}
              className="font-mono text-[13.5px]"
            />
          </Field>
          {message && (
            <Notice tone={message.tone} className="whitespace-pre-wrap">
              {message.text}
            </Notice>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="heat"
              pending={pending}
              onClick={() =>
                start(async () => {
                  if (await save()) {
                    setMessage({
                      tone: 'success',
                      text: coded
                        ? 'Saved. Verify it to make sure the solution still passes.'
                        : 'Saved.',
                    });
                    router.refresh();
                  }
                })
              }
            >
              Save
            </Button>
            {exercise.kind !== 'explain' && (
              <Button variant="temper" onClick={verify} pending={verifying}>
                <ShieldCheck aria-hidden="true" /> Save and verify
              </Button>
            )}
            <Button
              variant="ghost"
              className="ml-auto"
              onClick={() => {
                if (confirm('Delete this exercise?'))
                  start(async () => {
                    const r = await deleteExercise(exercise.id);
                    if (r.ok) router.refresh();
                    else setMessage({ tone: 'error', text: r.error });
                  });
              }}
            >
              <Trash2 aria-hidden="true" /> Delete
            </Button>
          </div>
        </div>
      )}
      {open && !secret && message && (
        <Notice tone="error" className="m-4">
          {message.text}
        </Notice>
      )}
    </Panel>
  );
}
