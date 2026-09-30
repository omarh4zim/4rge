'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  GraduationCap,
  Loader2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  completeOnboarding,
  type OnboardingInput,
} from '@/app/actions/onboarding';
import { createClient } from '@/lib/supabase/client';
import { usernameProblem, usernameSuggestions } from '@/lib/auth/username';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FormMessage } from '@/components/auth/AuthPanel';
import { StepProgress } from '@/components/auth/StepProgress';
import type { AccountType } from '@/lib/auth/gates';

export type PublicCourse = {
  id: string;
  title: string;
  description: string | null;
};

type Props = {
  userId: string;
  initialUsername: string;
  initialDisplayName: string;
  oauthAvatarUrl: string | null;
  publicCourses: PublicCourse[];
};

type Step = 'type' | 'profile' | 'first';
type Availability =
  'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'error';

const TYPES: {
  value: AccountType;
  title: string;
  blurb: string;
  icon: typeof BookOpen;
}[] = [
  {
    value: 'student',
    title: 'Student',
    blurb: "I'm taking a class",
    icon: BookOpen,
  },
  {
    value: 'teacher',
    title: 'Teacher',
    blurb: 'I teach a class',
    icon: GraduationCap,
  },
  {
    value: 'self_learner',
    title: 'Self-learner',
    blurb: "I'm learning on my own",
    icon: Sparkles,
  },
];

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export function OnboardingWizard({
  userId,
  initialUsername,
  initialDisplayName,
  oauthAvatarUrl,
  publicCourses,
}: Props) {
  const [step, setStep] = useState<Step>('type');
  const [accountType, setAccountType] = useState<AccountType | null>(null);
  const [username, setUsername] = useState(initialUsername);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [avatarUrl, setAvatarUrl] = useState(oauthAvatarUrl ?? '');
  const [institution, setInstitution] = useState('');
  // Async check results, keyed by the name they were computed for.
  const [checked, setChecked] = useState<{
    name: string;
    status: Availability;
    suggestions: string[];
  }>({
    name: '',
    status: 'idle',
    suggestions: [],
  });
  const [uploading, setUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move focus to the step heading so keyboard and screen-reader users follow along.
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

  // Live username availability (debounced). public_profiles is readable by signed-in users.
  useEffect(() => {
    if (usernameProblem(normalized)) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const supabase = createClient();
      const { data, error: e } = await supabase
        .from('public_profiles')
        .select('id')
        .eq('username', normalized)
        .maybeSingle();
      if (cancelled) return;
      if (e)
        return setChecked({
          name: normalized,
          status: 'error',
          suggestions: [],
        });
      if (!data || data.id === userId) {
        return setChecked({
          name: normalized,
          status: 'available',
          suggestions: [],
        });
      }
      const candidates = usernameSuggestions(normalized, 6);
      const { data: takenRows } = await supabase
        .from('public_profiles')
        .select('username')
        .in('username', candidates);
      const taken = new Set((takenRows ?? []).map((r) => String(r.username)));
      if (!cancelled) {
        setChecked({
          name: normalized,
          status: 'taken',
          suggestions: candidates.filter((c) => !taken.has(c)).slice(0, 3),
        });
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [normalized, userId]);

  async function uploadAvatar(file: File) {
    setAvatarError(null);
    if (!file.type.startsWith('image/'))
      return setAvatarError('Pick an image (PNG, JPG, WebP or GIF).');
    if (file.size > MAX_AVATAR_BYTES)
      return setAvatarError('That image is over 2 MB. Pick a smaller one.');
    setUploading(true);
    const ext =
      file.name
        .split('.')
        .pop()
        ?.toLowerCase()
        .replace(/[^a-z0-9]/g, '') || 'png';
    const path = `${userId}/avatar-${Date.now()}.${ext}`;
    const supabase = createClient();
    const { error: e } = await supabase.storage
      .from('avatars')
      .upload(path, file, { contentType: file.type });
    setUploading(false);
    if (e)
      return setAvatarError(
        "Upload didn't work. Try another image, or skip it for now."
      );
    setAvatarUrl(
      supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl
    );
  }

  const usernameMessage =
    fieldErrors.username ||
    (availability === 'invalid'
      ? localProblem
      : availability === 'taken'
        ? 'That username is taken.'
        : availability === 'error'
          ? "Couldn't check that name. You can still continue."
          : null);

  function finish(
    firstMove: OnboardingInput['firstMove'],
    exploreFirst = false
  ) {
    if (!accountType) return;
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await completeOnboarding({
        accountType,
        username: normalized,
        displayName,
        avatarUrl,
        institution,
        firstMove,
        exploreFirst,
      });
      // Success redirects; we only get here with a problem to show.
      if (result.error) setError(result.error);
      if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors);
        if (result.fieldErrors.username) setStep('profile');
      }
    });
  }

  const stepIndex = { type: 1, profile: 2, first: 3 }[step];

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full max-w-2xl space-y-6">
        <StepProgress current={3} />
        <div className="border-2 border-border bg-surface p-5 [box-shadow:var(--shadow-brutal-lg)] sm:p-8">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-muted">
            Set up your profile · {stepIndex} of 3
          </p>
          {error && (
            <div className="mt-4">
              <FormMessage>{error}</FormMessage>
            </div>
          )}

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="mt-3"
            >
              {step === 'type' && (
                <StepType
                  headingRef={headingRef}
                  value={accountType}
                  onChange={setAccountType}
                  onNext={() => setStep('profile')}
                />
              )}

              {step === 'profile' && (
                <form
                  className="space-y-5"
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (
                      availability === 'available' ||
                      availability === 'error'
                    )
                      setStep('first');
                  }}
                >
                  <h1
                    ref={headingRef}
                    tabIndex={-1}
                    className="text-2xl font-black uppercase tracking-tight focus:outline-none"
                  >
                    Your profile
                  </h1>
                  <p className="text-sm text-muted">
                    This is what classmates and the leaderboard will see.
                  </p>

                  <Field
                    id="username"
                    label="Username"
                    error={usernameMessage}
                    hint={
                      availability === 'available' ? (
                        <span className="flex items-center gap-1 text-green">
                          <Check className="size-3" aria-hidden="true" />{' '}
                          Available
                        </span>
                      ) : availability === 'checking' ? (
                        'Checking…'
                      ) : (
                        '3–20 characters: lowercase letters, digits and _. Starts with a letter.'
                      )
                    }
                  >
                    <Input
                      id="username"
                      value={username}
                      onChange={(e) => {
                        setUsername(
                          e.target.value.toLowerCase().replace(/\s/g, '')
                        );
                        setFieldErrors((f) => ({ ...f, username: '' }));
                      }}
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      maxLength={20}
                      hasError={Boolean(usernameMessage)}
                      aria-describedby={
                        usernameMessage ? 'username-error' : 'username-hint'
                      }
                    />
                  </Field>
                  {suggestions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="text-muted">Try:</span>
                      {suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setUsername(s)}
                          className="min-h-11 border-2 border-border px-3 font-mono text-sm text-text hover:border-cyan hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}

                  <Field
                    id="displayName"
                    label="Display name"
                    hint="Optional. Your real name or a nickname."
                  >
                    <Input
                      id="displayName"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={60}
                      autoComplete="name"
                    />
                  </Field>

                  {accountType === 'teacher' && (
                    <Field
                      id="institution"
                      label="Institution"
                      hint="Optional. Shown on your courses."
                    >
                      <Input
                        id="institution"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        maxLength={120}
                        autoComplete="organization"
                      />
                    </Field>
                  )}

                  <AvatarPicker
                    avatarUrl={avatarUrl}
                    initial={(displayName || username || '?')
                      .charAt(0)
                      .toUpperCase()}
                    uploading={uploading}
                    error={avatarError}
                    onPick={uploadAvatar}
                    onClear={() => setAvatarUrl('')}
                  />

                  <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-between">
                    <Button
                      type="button"
                      variant="ghost"
                      size="lg"
                      onClick={() => setStep('type')}
                    >
                      <ArrowLeft /> Back
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      disabled={
                        !(
                          availability === 'available' ||
                          availability === 'error'
                        ) || uploading
                      }
                    >
                      Continue <ArrowRight />
                    </Button>
                  </div>
                </form>
              )}

              {step === 'first' && accountType && (
                <StepFirstMove
                  headingRef={headingRef}
                  accountType={accountType}
                  publicCourses={publicCourses}
                  pending={pending}
                  joinError={fieldErrors.joinCode}
                  onBack={() => setStep('profile')}
                  onFinish={finish}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}

// ── Step A ────────────────────────────────────────────────────────────────

function StepType({
  headingRef,
  value,
  onChange,
  onNext,
}: {
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  value: AccountType | null;
  onChange: (v: AccountType) => void;
  onNext: () => void;
}) {
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (value) onNext();
      }}
    >
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-black uppercase tracking-tight focus:outline-none"
      >
        Who are you?
      </h1>
      <p className="text-sm text-muted">
        This sets up your home screen. You can change it later in Settings.
      </p>
      <fieldset>
        <legend className="sr-only">Account type</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {TYPES.map(({ value: v, title, blurb, icon: Icon }) => {
            const selected = value === v;
            return (
              <label
                key={v}
                className={[
                  'relative flex min-h-32 cursor-pointer flex-col gap-2 border-2 p-4 transition-colors duration-150',
                  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cyan',
                  selected
                    ? 'border-cyan bg-cyan/10 [box-shadow:var(--shadow-brutal-cyan)]'
                    : 'border-border bg-bg hover:border-muted',
                ].join(' ')}
              >
                <input
                  type="radio"
                  name="accountType"
                  value={v}
                  checked={selected}
                  onChange={() => onChange(v)}
                  className="sr-only"
                />
                <Icon
                  className={`size-6 ${selected ? 'text-cyan' : 'text-muted'}`}
                  aria-hidden="true"
                />
                <span className="font-mono text-sm font-bold uppercase tracking-widest text-text">
                  {title}
                </span>
                <span className="text-sm text-muted">{blurb}</span>
                {selected && (
                  <Check
                    className="absolute right-3 top-3 size-5 text-cyan"
                    aria-hidden="true"
                  />
                )}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="lg" disabled={!value}>
          Continue <ArrowRight />
        </Button>
      </div>
    </form>
  );
}

// ── Avatar ────────────────────────────────────────────────────────────────

function AvatarPicker({
  avatarUrl,
  initial,
  uploading,
  error,
  onPick,
  onClear,
}: {
  avatarUrl: string;
  initial: string;
  uploading: boolean;
  error: string | null;
  onPick: (f: File) => void;
  onClear: () => void;
}) {
  const inputId = useId();
  return (
    <div className="space-y-2">
      <p className="font-mono text-xs font-bold uppercase tracking-widest text-text">
        Photo (optional)
      </p>
      <div className="flex items-center gap-4">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden border-2 border-border bg-elevated font-mono text-2xl font-black text-muted">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- user avatar from Supabase Storage / OAuth
            <img
              src={avatarUrl}
              alt="Your photo"
              className="size-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span aria-hidden="true">{initial}</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <label
            htmlFor={inputId}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 border-2 border-border px-3 font-mono text-xs font-bold uppercase tracking-widest text-text hover:border-cyan hover:text-cyan has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-cyan"
          >
            {uploading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="size-4" aria-hidden="true" />
            )}
            {uploading ? 'Uploading…' : avatarUrl ? 'Change' : 'Upload'}
            <input
              id={inputId}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onPick(f);
                e.target.value = '';
              }}
            />
          </label>
          {avatarUrl && (
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={onClear}
              className="min-h-11"
            >
              <X /> Remove
            </Button>
          )}
        </div>
      </div>
      {error ? (
        <p className="text-sm text-danger">{error}</p>
      ) : (
        <p className="text-xs text-muted">PNG, JPG, WebP or GIF, up to 2 MB.</p>
      )}
    </div>
  );
}

// ── Step C ────────────────────────────────────────────────────────────────

type Preview = {
  state: 'idle' | 'checking' | 'found' | 'none' | 'limited' | 'error';
  title?: string;
  teacher?: string | null;
};

function StepFirstMove({
  headingRef,
  accountType,
  publicCourses,
  pending,
  joinError,
  onBack,
  onFinish,
}: {
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  accountType: AccountType;
  publicCourses: PublicCourse[];
  pending: boolean;
  joinError?: string;
  onBack: () => void;
  onFinish: (
    move: OnboardingInput['firstMove'],
    exploreFirst?: boolean
  ) => void;
}) {
  const [code, setCode] = useState('');
  const [result, setResult] = useState<Preview & { code: string }>({
    code: '',
    state: 'idle',
  });
  const [courseId, setCourseId] = useState<string | null>(null);
  const preview: Preview =
    code.length !== 8
      ? { state: 'idle' }
      : result.code === code
        ? result
        : { state: 'checking' };

  // Live check once the code is complete: shows the course before joining.
  // Each unknown code counts toward the 10/hour guessing limit (doc 07).
  useEffect(() => {
    if (accountType !== 'student' || code.length !== 8) return;
    let cancelled = false;
    createClient()
      .rpc('preview_course_by_code', { p_code: code })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error)
          return setResult({
            code,
            state: error.code === 'RL429' ? 'limited' : 'error',
          });
        const row = data?.[0];
        setResult(
          row
            ? {
                code,
                state: 'found',
                title: row.title,
                teacher: row.teacher_name,
              }
            : { code, state: 'none' }
        );
      });
    return () => {
      cancelled = true;
    };
  }, [code, accountType]);

  const back = (
    <Button
      type="button"
      variant="ghost"
      size="lg"
      onClick={onBack}
      disabled={pending}
    >
      <ArrowLeft /> Back
    </Button>
  );

  if (accountType === 'student') {
    const previewMsg =
      joinError ??
      (preview.state === 'none'
        ? 'No open class uses that code. Check it with your teacher.'
        : preview.state === 'limited'
          ? 'Too many wrong codes. Wait an hour, or ask your teacher to check the code.'
          : preview.state === 'error'
            ? "Couldn't check that code right now. Try again in a moment."
            : null);
    return (
      <form
        className="space-y-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (preview.state === 'found') onFinish({ kind: 'join', code });
        }}
      >
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-black uppercase tracking-tight focus:outline-none"
        >
          Join your class
        </h1>
        <p className="text-sm text-muted">
          Your teacher shared an 8-character class code.
        </p>
        <Field
          id="joinCode"
          label="Class code"
          error={previewMsg}
          hint={
            preview.state === 'checking'
              ? 'Checking…'
              : 'Letters and digits, e.g. K7MX2QPA.'
          }
        >
          <Input
            id="joinCode"
            value={code}
            onChange={(e) =>
              setCode(
                e.target.value
                  .toUpperCase()
                  .replace(/[^A-Z0-9]/g, '')
                  .slice(0, 8)
              )
            }
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="font-mono text-lg uppercase tracking-[0.3em]"
            hasError={Boolean(previewMsg)}
            aria-describedby={previewMsg ? 'joinCode-error' : 'joinCode-hint'}
          />
        </Field>
        {preview.state === 'found' && (
          <div
            role="status"
            className="border-2 border-green bg-green/10 p-4 [box-shadow:var(--shadow-brutal-green)]"
          >
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-green">
              You&apos;re about to join
            </p>
            <p className="mt-1 text-lg font-bold text-text">{preview.title}</p>
            {preview.teacher && (
              <p className="text-sm text-muted">with {preview.teacher}</p>
            )}
          </div>
        )}
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
          {back}
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={pending}
              onClick={() => onFinish({ kind: 'none' })}
            >
              I&apos;ll do it later
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={pending || preview.state !== 'found'}
            >
              {pending ? 'Joining…' : 'Join and finish'}
            </Button>
          </div>
        </div>
      </form>
    );
  }

  if (accountType === 'self_learner') {
    return (
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (courseId) onFinish({ kind: 'enroll', courseId });
        }}
      >
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-black uppercase tracking-tight focus:outline-none"
        >
          Pick a course
        </h1>
        <p className="text-sm text-muted">
          Start with one. You can join more any time.
        </p>
        {publicCourses.length === 0 ? (
          <p className="border-2 border-dashed border-border p-4 text-sm text-muted">
            No public courses are open yet. Explore the sandbox while we get
            them ready.
          </p>
        ) : (
          <fieldset>
            <legend className="sr-only">Public courses</legend>
            <div className="grid gap-3">
              {publicCourses.map((c) => {
                const selected = courseId === c.id;
                return (
                  <label
                    key={c.id}
                    className={[
                      'flex cursor-pointer items-start gap-3 border-2 p-4 transition-colors duration-150',
                      'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cyan',
                      selected
                        ? 'border-cyan bg-cyan/10'
                        : 'border-border bg-bg hover:border-muted',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      name="course"
                      value={c.id}
                      checked={selected}
                      onChange={() => setCourseId(c.id)}
                      className="sr-only"
                    />
                    <BookOpen
                      className={`mt-0.5 size-5 shrink-0 ${selected ? 'text-cyan' : 'text-muted'}`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block font-bold text-text">
                        {c.title}
                      </span>
                      {c.description && (
                        <span className="mt-1 block text-sm text-muted">
                          {c.description}
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
          {back}
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={pending}
              onClick={() => onFinish({ kind: 'none' })}
            >
              Just explore
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={pending || !courseId}
            >
              {pending ? 'Starting…' : 'Start this course'}
            </Button>
          </div>
        </div>
      </form>
    );
  }

  // Teacher
  return (
    <div className="space-y-5">
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-black uppercase tracking-tight focus:outline-none"
      >
        Your first move
      </h1>
      <p className="text-sm text-muted">
        Create a private course, share its code with your class, and build
        lessons and graded quests.
      </p>
      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        {back}
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={pending}
            onClick={() => onFinish({ kind: 'none' }, true)}
          >
            Explore first
          </Button>
          <Button
            type="button"
            variant="primary"
            size="lg"
            disabled={pending}
            onClick={() => onFinish({ kind: 'none' })}
          >
            {pending ? 'Finishing…' : 'Create your first course'}
          </Button>
        </div>
      </div>
    </div>
  );
}
