'use client';

/**
 * "Join with code" (docs 05, 11): type the class code → see the course name
 * and teacher → confirm → joined. The preview and the join both go through
 * the rate-limited RPCs (10 wrong codes per hour per user, doc 07).
 * Signed-out visitors are sent to sign up first.
 */

import Link from 'next/link';
import { useId, useState, useTransition } from 'react';
import { KeyRound } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/auth/AuthPanel';
import { joinCourseByCode } from '@/app/actions/courses';
import { JOIN_LIMITED, normalizeJoinCode } from '@/lib/courses/join';

type Preview =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'found'; code: string; title: string; teacher: string | null }
  | { state: 'none' | 'limited' | 'error' };

export function JoinCodeBox({
  signedIn,
  compact = false,
}: {
  signedIn: boolean;
  /** Dashboard empty state: no heading, tighter spacing. */
  compact?: boolean;
}) {
  const inputId = useId();
  const [code, setCode] = useState('');
  const [preview, setPreview] = useState<Preview>({ state: 'idle' });
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, startJoin] = useTransition();

  const found = preview.state === 'found' && preview.code === code;

  async function check() {
    setJoinError(null);
    if (code.length < 6) {
      setPreview({ state: 'idle' });
      setJoinError('Class codes are 6–8 letters and digits.');
      return;
    }
    setPreview({ state: 'checking' });
    const { data, error } = await createClient().rpc('preview_course_by_code', {
      p_code: code,
    });
    if (error)
      return setPreview({
        state: error.code === 'RL429' ? 'limited' : 'error',
      });
    const row = data?.[0];
    setPreview(
      row
        ? { state: 'found', code, title: row.title, teacher: row.teacher_name }
        : { state: 'none' }
    );
  }

  function join() {
    startJoin(async () => {
      const res = await joinCourseByCode(code);
      if (res?.error) setJoinError(res.error);
    });
  }

  const message =
    joinError ??
    (preview.state === 'none'
      ? 'No open class uses that code. Check it with your teacher.'
      : preview.state === 'limited'
        ? JOIN_LIMITED
        : preview.state === 'error'
          ? "Couldn't check that code right now. Try again in a moment."
          : null);

  if (!signedIn) {
    return (
      <section
        aria-labelledby={`${inputId}-title`}
        className="border-2 border-cyan bg-surface p-5 [box-shadow:var(--shadow-brutal-cyan)]"
      >
        <h2
          id={`${inputId}-title`}
          className="flex items-center gap-2 font-mono text-sm font-black uppercase tracking-widest text-cyan"
        >
          <KeyRound className="h-4 w-4" aria-hidden /> Have a class code?
        </h2>
        <p className="mt-2 text-sm text-muted">
          Create a free account, then enter the code your teacher shared.
        </p>
        <Link
          href="/signup"
          className="mt-4 inline-flex h-11 items-center border-2 border-cyan bg-cyan px-5 font-mono text-xs font-bold uppercase tracking-widest text-black press-down [box-shadow:var(--shadow-brutal-white)]"
        >
          Sign up to join
        </Link>
      </section>
    );
  }

  return (
    <section
      aria-labelledby={`${inputId}-title`}
      className={
        compact
          ? 'space-y-4'
          : 'space-y-4 border-2 border-cyan bg-surface p-5 [box-shadow:var(--shadow-brutal-cyan)]'
      }
    >
      <h2
        id={`${inputId}-title`}
        className={
          compact
            ? 'sr-only'
            : 'flex items-center gap-2 font-mono text-sm font-black uppercase tracking-widest text-cyan'
        }
      >
        <KeyRound className="h-4 w-4" aria-hidden /> Join with code
      </h2>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (found) join();
          else void check();
        }}
        className="space-y-4"
      >
        <Field
          id={inputId}
          label="Class code"
          error={message}
          hint={
            preview.state === 'checking'
              ? 'Checking…'
              : 'The 6–8 character code from your teacher, e.g. K7MX2QPA.'
          }
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input
              id={inputId}
              value={code}
              onChange={(e) => {
                setCode(normalizeJoinCode(e.target.value));
                setJoinError(null);
              }}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="font-mono text-lg uppercase tracking-[0.3em]"
              hasError={Boolean(message)}
              aria-describedby={
                message ? `${inputId}-error` : `${inputId}-hint`
              }
            />
            {!found && (
              <Button
                type="submit"
                variant="secondary"
                size="lg"
                disabled={preview.state === 'checking' || code.length === 0}
              >
                {preview.state === 'checking' ? 'Checking…' : 'Find class'}
              </Button>
            )}
          </div>
        </Field>
        {found && (
          <div
            role="status"
            className="space-y-3 border-2 border-green bg-green/10 p-4 [box-shadow:var(--shadow-brutal-green)]"
          >
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-green">
                You&apos;re about to join
              </p>
              <p className="mt-1 text-lg font-bold text-text">
                {preview.title}
              </p>
              {preview.teacher && (
                <p className="text-sm text-muted">with {preview.teacher}</p>
              )}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={joining}
              >
                {joining ? 'Joining…' : 'Join class'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="lg"
                disabled={joining}
                onClick={() => {
                  setCode('');
                  setPreview({ state: 'idle' });
                }}
              >
                Not this one
              </Button>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
