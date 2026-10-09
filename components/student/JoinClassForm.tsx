'use client';

import { useEffect, useState, useTransition } from 'react';
import { joinCourseByCode } from '@/app/actions/courses';
import { normalizeJoinCode } from '@/lib/courses/join';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Panel } from '@/components/ui/panel';

type Preview =
  | { state: 'idle' | 'checking' | 'none' | 'limited' | 'error' }
  | { state: 'found'; title: string; teacher: string | null };

/** Class code → live preview → join (join_course_by_code holds the rules). */
export function JoinClassForm({ compact = false }: { compact?: boolean }) {
  const [code, setCode] = useState('');
  const [preview, setPreview] = useState<Preview>({ state: 'idle' });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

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

  const message =
    error ??
    (preview.state === 'none'
      ? "That code doesn't match an open class. Check it with your teacher."
      : preview.state === 'limited'
        ? 'Too many wrong codes. Wait an hour, or ask your teacher to check the code.'
        : preview.state === 'error'
          ? "Couldn't check that code. Try again."
          : null);

  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (preview.state !== 'found') return;
        setError(null);
        start(async () => {
          const r = await joinCourseByCode(code);
          if (r?.error) setError(r.error);
        });
      }}
    >
      <label htmlFor="class-code" className="text-[14px] font-bold">
        {compact ? 'Join another class' : 'Class code'}
      </label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="class-code"
          value={code}
          placeholder="K7M2Q9XA"
          onChange={(e) => {
            setCode(normalizeJoinCode(e.target.value));
            setPreview({ state: 'idle' });
            setError(null);
          }}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className="h-12 min-w-0 flex-1 basis-56 font-mono text-[18px] tracking-[0.25em]"
          hasError={Boolean(message)}
          aria-describedby="class-code-msg"
        />
        <Button
          type="submit"
          variant="heat"
          size="lg"
          pending={pending}
          disabled={preview.state !== 'found'}
        >
          Join
        </Button>
      </div>
      <p
        id="class-code-msg"
        className={
          message ? 'text-[13.5px] text-danger' : 'text-[13px] text-muted'
        }
        role={message ? 'alert' : undefined}
      >
        {message ??
          (preview.state === 'checking'
            ? 'Looking it up…'
            : 'Your teacher shares an 8-character code.')}
      </p>
      {preview.state === 'found' && (
        <Panel tone="heat" className="p-4" role="status">
          <p className="text-[13px] text-muted">You&apos;re joining</p>
          <p className="mt-1 font-display text-[26px] font-extrabold leading-tight">
            {preview.title}
          </p>
          {preview.teacher && (
            <p className="text-[14px] text-muted">with {preview.teacher}</p>
          )}
        </Panel>
      )}
    </form>
  );
}
