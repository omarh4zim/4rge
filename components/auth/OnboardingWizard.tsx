'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { BookOpen, Check, GraduationCap } from 'lucide-react';
import {
  completeOnboarding,
  type OnboardingInput,
} from '@/app/actions/onboarding';
import { createClient } from '@/lib/supabase/client';
import { usernameProblem, usernameSuggestions } from '@/lib/auth/username';
import { normalizeJoinCode } from '@/lib/courses/join';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Panel } from '@/components/ui/panel';
import { Field, FormMessage } from '@/components/auth/AuthPanel';
import { StepProgress } from '@/components/auth/StepProgress';
import type { AccountType } from '@/lib/auth/gates';
import { cn } from '@/lib/utils';

type Step = 'type' | 'profile' | 'join';
type Availability =
  'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'error';
type Preview =
  | { state: 'idle' | 'checking' | 'none' | 'limited' | 'error' }
  | { state: 'found'; title: string; teacher: string | null };

/**
 * Onboarding (doc 11): who you are → your name in class → (students) your
 * class code. Teachers land on /teach to create their class.
 */
export function OnboardingWizard({
  initialUsername,
  initialDisplayName,
  oauthAvatarUrl,
  intendedRole,
}: {
  initialUsername: string;
  initialDisplayName: string;
  oauthAvatarUrl: string | null;
  intendedRole: AccountType;
}) {
  const [step, setStep] = useState<Step>('type');
  const [accountType, setAccountType] = useState<AccountType>(intendedRole);
  const [username, setUsername] = useState(initialUsername);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [institution, setInstitution] = useState('');
  const [code, setCode] = useState('');
  const [checked, setChecked] = useState<{
    name: string;
    status: Availability;
    suggestions: string[];
  }>({ name: '', status: 'idle', suggestions: [] });
  const [preview, setPreview] = useState<Preview>({ state: 'idle' });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const normalized = username.trim().toLowerCase();
  const localProblem = usernameProblem(normalized);
  const availability: Availability = localProblem
    ? normalized
      ? 'invalid'
      : 'idle'
    : checked.name === normalized
      ? checked.status
      : 'checking';
  const suggestions = checked.name === normalized ? checked.suggestions : [];

  // Live username availability (debounced).
  useEffect(() => {
    if (usernameProblem(normalized)) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const supabase = createClient();
      const { data, error: e } = await supabase.rpc('usernames_taken', {
        p_names: [normalized],
      });
      if (cancelled) return;
      if (e)
        return setChecked({
          name: normalized,
          status: 'error',
          suggestions: [],
        });
      if (!data?.length)
        return setChecked({
          name: normalized,
          status: 'available',
          suggestions: [],
        });
      const candidates = usernameSuggestions(normalized, 6);
      const { data: takenRows } = await supabase.rpc('usernames_taken', {
        p_names: candidates,
      });
      const taken = new Set((takenRows ?? []).map(String));
      if (!cancelled)
        setChecked({
          name: normalized,
          status: 'taken',
          suggestions: candidates.filter((c) => !taken.has(c)).slice(0, 3),
        });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [normalized]);

  // Class preview once the code is complete (8 characters).
  useEffect(() => {
    if (code.length !== 8) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      setPreview({ state: 'checking' });
      const { data, error: e } = await createClient().rpc(
        'preview_course_by_code',
        {
          p_code: code,
        }
      );
      if (cancelled) return;
      if (e)
        return setPreview({ state: e.code === 'RL429' ? 'limited' : 'error' });
      const row = data?.[0];
      setPreview(
        row
          ? { state: 'found', title: row.title, teacher: row.teacher_name }
          : { state: 'none' }
      );
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [code]);

  const usernameMessage =
    fieldErrors.username ||
    (availability === 'invalid'
      ? localProblem
      : availability === 'taken'
        ? 'That username is taken.'
        : availability === 'error'
          ? "Couldn't check that name. You can still continue."
          : null);

  function finish(firstMove: OnboardingInput['firstMove']) {
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await completeOnboarding({
        accountType,
        username: normalized,
        displayName,
        avatarUrl: oauthAvatarUrl ?? '',
        institution,
        firstMove,
      });
      // Success redirects; we only get here with a problem to show.
      if (result.error) setError(result.error);
      if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors);
        if (result.fieldErrors.username) setStep('profile');
      }
    });
  }

  const heading =
    'text-[clamp(40px,5vw,56px)] leading-[0.95] focus:outline-none';
  const previewMessage =
    fieldErrors.joinCode ||
    (preview.state === 'none'
      ? "That code doesn't match an open class. Check it with your teacher."
      : preview.state === 'limited'
        ? 'Too many wrong codes. Wait an hour, or ask your teacher to check the code.'
        : preview.state === 'error'
          ? "Couldn't check that code. Try again."
          : null);

  return (
    <div className="w-full max-w-[520px] space-y-8">
      <StepProgress current={3} />
      {error && <FormMessage>{error}</FormMessage>}

      {step === 'type' && (
        <div className="space-y-6">
          <h1 ref={headingRef} tabIndex={-1} className={heading}>
            Who are you here as?
          </h1>
          <div
            role="radiogroup"
            aria-label="Account type"
            className="grid gap-3 sm:grid-cols-2"
          >
            {(
              [
                {
                  value: 'student',
                  title: 'Student',
                  body: "I'm taking a class",
                  icon: BookOpen,
                },
                {
                  value: 'teacher',
                  title: 'Teacher',
                  body: 'I teach a course',
                  icon: GraduationCap,
                },
              ] as const
            ).map((o) => {
              const on = accountType === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setAccountType(o.value)}
                  className={cn(
                    'relative flex flex-col items-start gap-3 rounded-[var(--radius-lg)] border p-5 text-left transition-[border-color,box-shadow,background-color]',
                    on
                      ? 'border-ember/60 bg-ember/8 shadow-[var(--shadow-heat)]'
                      : 'border-line bg-surface hover:border-line-strong'
                  )}
                >
                  <o.icon
                    className={cn('size-6', on ? 'text-ember' : 'text-muted')}
                    aria-hidden="true"
                  />
                  <span className="font-display text-[28px] font-extrabold leading-none">
                    {o.title}
                  </span>
                  <span className="text-[14.5px] text-muted">{o.body}</span>
                  {on && (
                    <Check
                      className="absolute right-4 top-4 size-5 text-ember"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
          <Button
            variant="heat"
            size="lg"
            className="w-full"
            onClick={() => setStep('profile')}
          >
            Continue
          </Button>
        </div>
      )}

      {step === 'profile' && (
        <form
          className="space-y-5"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (availability !== 'available' && availability !== 'error')
              return;
            if (accountType === 'teacher') finish({ kind: 'none' });
            else setStep('join');
          }}
        >
          <h1 ref={headingRef} tabIndex={-1} className={heading}>
            Your name in class
          </h1>
          <p className="text-[16px] text-muted">
            {accountType === 'teacher'
              ? 'Students see your display name when they join your class.'
              : 'Your teacher sees this in the class list. Nobody else does.'}
          </p>
          <Field
            id="username"
            label="Username"
            error={usernameMessage}
            hint={
              availability === 'available'
                ? 'Available.'
                : availability === 'checking'
                  ? 'Checking…'
                  : '3–20 characters: lowercase letters, numbers and _.'
            }
          >
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              hasError={Boolean(usernameMessage)}
              aria-describedby={
                usernameMessage ? 'username-error' : 'username-hint'
              }
            />
          </Field>
          {suggestions.length > 0 && (
            <p className="flex flex-wrap items-center gap-2 text-[14px] text-muted">
              Try:
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setUsername(s)}
                  className="rounded-full border border-line px-3 py-1 text-text hover:border-straw/60"
                >
                  {s}
                </button>
              ))}
            </p>
          )}
          <Field
            id="displayName"
            label="Display name (optional)"
            error={fieldErrors.displayName}
          >
            <Input
              id="displayName"
              value={displayName}
              maxLength={60}
              onChange={(e) => setDisplayName(e.target.value)}
              autoComplete="name"
            />
          </Field>
          {accountType === 'teacher' && (
            <Field
              id="institution"
              label="University (optional)"
              error={fieldErrors.institution}
            >
              <Input
                id="institution"
                value={institution}
                maxLength={120}
                onChange={(e) => setInstitution(e.target.value)}
                autoComplete="organization"
              />
            </Field>
          )}
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="lg"
              onClick={() => setStep('type')}
            >
              Back
            </Button>
            <Button
              type="submit"
              variant="heat"
              size="lg"
              className="flex-1"
              pending={pending}
              disabled={
                availability !== 'available' && availability !== 'error'
              }
            >
              {accountType === 'teacher' ? 'Finish' : 'Continue'}
            </Button>
          </div>
        </form>
      )}

      {step === 'join' && (
        <form
          className="space-y-5"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (preview.state === 'found') finish({ kind: 'join', code });
          }}
        >
          <h1 ref={headingRef} tabIndex={-1} className={heading}>
            Join your class
          </h1>
          <p className="text-[16px] text-muted">
            Your teacher shared an 8-character class code.
          </p>
          <Field
            id="joinCode"
            label="Class code"
            error={previewMessage}
            hint={
              preview.state === 'checking'
                ? 'Looking it up…'
                : 'Letters and numbers, like K7M2Q9XA.'
            }
          >
            <Input
              id="joinCode"
              value={code}
              onChange={(e) => {
                setCode(normalizeJoinCode(e.target.value));
                setPreview({ state: 'idle' });
              }}
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className="h-14 text-center font-mono text-[24px] tracking-[0.3em]"
              hasError={Boolean(previewMessage)}
              aria-describedby={
                previewMessage ? 'joinCode-error' : 'joinCode-hint'
              }
            />
          </Field>
          {preview.state === 'found' && (
            <Panel tone="heat" className="p-4" role="status">
              <p className="text-[13px] text-muted">You&apos;re joining</p>
              <p className="mt-1 font-display text-[28px] font-extrabold leading-tight">
                {preview.title}
              </p>
              {preview.teacher && (
                <p className="text-[14px] text-muted">with {preview.teacher}</p>
              )}
            </Panel>
          )}
          <Button
            type="submit"
            variant="heat"
            size="lg"
            className="w-full"
            pending={pending}
            disabled={preview.state !== 'found'}
          >
            Join and start
          </Button>
          <div className="flex flex-wrap justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setStep('profile')}
            >
              Back
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => finish({ kind: 'none' })}
            >
              I&apos;ll join later
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
