'use client';

import { CODE_LENGTH } from '@/lib/auth/codes';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Download, LogOut, ShieldAlert } from 'lucide-react';
import {
  changePassword,
  changeUsername,
  confirmEmailChange,
  deleteAccount,
  requestEmailChange,
  setAccountType,
} from '@/app/actions/account';
import { signOut } from '@/app/actions/auth';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FormMessage } from '@/components/auth/AuthPanel';
import { OtpInput } from '@/components/auth/OtpInput';
import { PasswordField } from '@/components/auth/PasswordField';
import type { AccountType } from '@/lib/auth/gates';
import type { EnabledProviders, OAuthProvider } from '@/lib/auth/providers';
import type { FormState } from '@/lib/auth/schemas';

type Props = {
  email: string;
  username: string;
  usernameChangedAt: string | null;
  accountType: AccountType;
  providers: string[];
  enabledProviders: EnabledProviders;
  ownsCourses: boolean;
};

const DAY = 24 * 60 * 60 * 1000;

function Card({
  title,
  danger,
  children,
}: {
  title: string;
  danger?: boolean;
  children: React.ReactNode;
}) {
  const id = `acct-${title.toLowerCase().replace(/[^a-z]+/g, '-')}`;
  return (
    <section
      aria-labelledby={id}
      className={[
        'space-y-4 border-2 p-5 sm:p-6',
        danger
          ? 'border-danger bg-danger/5 [box-shadow:var(--shadow-brutal-red)]'
          : 'border-border bg-surface [box-shadow:var(--shadow-brutal)]',
      ].join(' ')}
    >
      <h3
        id={id}
        className={`font-mono text-xs font-bold uppercase tracking-widest ${danger ? 'text-danger' : 'text-text'}`}
      >
        {title}
      </h3>
      {children}
    </section>
  );
}

function Result({ state }: { state: FormState }) {
  if (state.error) return <FormMessage>{state.error}</FormMessage>;
  if (state.notice)
    return <FormMessage tone="success">{state.notice}</FormMessage>;
  return null;
}

export function AccountSettings(props: Props) {
  return (
    <div className="space-y-6">
      <UsernameCard
        username={props.username}
        changedAt={props.usernameChangedAt}
      />
      <AccountTypeCard
        current={props.accountType}
        ownsCourses={props.ownsCourses}
      />
      <EmailCard email={props.email} />
      <PasswordCard
        hasPassword={props.providers.includes('email')}
        email={props.email}
      />
      <ProvidersCard
        providers={props.providers}
        enabled={props.enabledProviders}
      />
      <SessionsAndDataCard />
      <DeleteCard
        username={props.username}
        ownsCourses={props.ownsCourses}
        hasPassword={props.providers.includes('email')}
      />
    </div>
  );
}

// ── Username ────────────────────────────────────────────────────────────────

function UsernameCard({
  username,
  changedAt,
}: {
  username: string;
  changedAt: string | null;
}) {
  const [value, setValue] = useState(username);
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  // Rendered on the server's clock would be nicer, but the date is only a hint;
  // the DB enforces the 30 days.
  const [now] = useState(() => Date.now());
  const nextAllowed = changedAt
    ? new Date(new Date(changedAt).getTime() + 30 * DAY)
    : null;
  const locked = nextAllowed !== null && nextAllowed.getTime() > now;

  return (
    <Card title="Username">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => setState(await changeUsername(value)));
        }}
      >
        <Field
          id="settings-username"
          label="Username"
          error={state.fieldErrors?.username}
          hint={
            locked
              ? `You can change it again on ${nextAllowed!.toLocaleDateString()}.`
              : 'You can change your username once every 30 days.'
          }
        >
          <Input
            id="settings-username"
            value={value}
            onChange={(e) =>
              setValue(e.target.value.toLowerCase().replace(/\s/g, ''))
            }
            maxLength={20}
            disabled={locked}
            hasError={Boolean(state.fieldErrors?.username)}
            autoCapitalize="none"
            spellCheck={false}
          />
        </Field>
        <Result state={state} />
        <Button
          type="submit"
          variant="secondary"
          disabled={pending || locked || value === username}
        >
          {pending ? 'Saving…' : 'Change username'}
        </Button>
      </form>
    </Card>
  );
}

// ── Account type ─────────────────────────────────────────────────────────────

const TYPE_LABELS: Record<AccountType, string> = {
  student: 'Student',
  self_learner: 'Self-learner',
  teacher: 'Teacher',
};

function AccountTypeCard({
  current,
  ownsCourses,
}: {
  current: AccountType;
  ownsCourses: boolean;
}) {
  const [value, setValue] = useState<AccountType>(current);
  const [confirmTeacher, setConfirmTeacher] = useState(false);
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  const router = useRouter();
  const lockedTeacher = current === 'teacher' && ownsCourses;

  function save() {
    start(async () => {
      const r = await setAccountType(value);
      setState(r);
      setConfirmTeacher(false);
      if (!r.error) router.refresh();
    });
  }

  return (
    <Card title="Account type">
      <fieldset className="space-y-3" disabled={pending}>
        <legend className="sr-only">Account type</legend>
        {(Object.keys(TYPE_LABELS) as AccountType[]).map((t) => (
          <label
            key={t}
            className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"
          >
            <input
              type="radio"
              name="account-type"
              value={t}
              checked={value === t}
              onChange={() => {
                setValue(t);
                setConfirmTeacher(false);
              }}
              disabled={lockedTeacher && t !== 'teacher'}
              className="size-5 accent-[var(--cyan)]"
            />
            <span className="text-text">{TYPE_LABELS[t]}</span>
          </label>
        ))}
      </fieldset>
      {lockedTeacher && (
        <p className="text-sm text-muted">
          You own courses, so you stay a Teacher until you archive or transfer
          them.
        </p>
      )}
      {confirmTeacher && (
        <FormMessage tone="info">
          Teacher accounts can create private courses and see their own
          students&apos; work. It doesn&apos;t give access to anyone else&apos;s
          classes. Save again to confirm.
        </FormMessage>
      )}
      <Result state={state} />
      <Button
        type="button"
        variant="secondary"
        disabled={pending || value === current}
        onClick={() =>
          value === 'teacher' && !confirmTeacher
            ? setConfirmTeacher(true)
            : save()
        }
      >
        {pending
          ? 'Saving…'
          : confirmTeacher
            ? 'Yes, make me a Teacher'
            : 'Save account type'}
      </Button>
    </Card>
  );
}

// ── Email ────────────────────────────────────────────────────────────────────

function EmailCard({ email }: { email: string }) {
  const [newEmail, setNewEmail] = useState('');
  const [stage, setStage] = useState<'idle' | 'codes'>('idle');
  const [currentCode, setCurrentCode] = useState('');
  const [newCode, setNewCode] = useState('');
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  const router = useRouter();
  const f = state.fieldErrors ?? {};

  return (
    <Card title="Email">
      <p className="text-sm text-muted">
        Signed in as <strong className="break-all text-text">{email}</strong>
      </p>
      {stage === 'idle' ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await requestEmailChange(newEmail);
              setState(r);
              if (!r.error && !r.fieldErrors) setStage('codes');
            });
          }}
        >
          <Field id="new-email" label="New email" error={f.email}>
            <Input
              id="new-email"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              autoComplete="email"
              hasError={Boolean(f.email)}
            />
          </Field>
          <Result state={state} />
          <Button
            type="submit"
            variant="secondary"
            disabled={pending || !newEmail}
          >
            {pending ? 'Sending codes…' : 'Change email'}
          </Button>
        </form>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await confirmEmailChange({
                newEmail,
                currentCode,
                newCode,
              });
              setState(r);
              if (!r.error && !r.fieldErrors) {
                setStage('idle');
                setNewEmail('');
                router.refresh();
              }
            });
          }}
        >
          {state.notice && !state.fieldErrors && (
            <FormMessage tone="info">{state.notice}</FormMessage>
          )}
          <div className="space-y-2">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-text">
              Code sent to {email}
            </p>
            <OtpInput
              value={currentCode}
              onChange={setCurrentCode}
              name="currentCode"
              hasError={Boolean(f.currentCode)}
              label="Code from current email"
            />
            {f.currentCode && (
              <p className="text-sm text-danger">{f.currentCode}</p>
            )}
          </div>
          <div className="space-y-2">
            <p className="break-all font-mono text-xs font-bold uppercase tracking-widest text-text">
              Code sent to {newEmail}
            </p>
            <OtpInput
              value={newCode}
              onChange={setNewCode}
              name="newCode"
              hasError={Boolean(f.newCode)}
              label="Code from new email"
            />
            {f.newCode && <p className="text-sm text-danger">{f.newCode}</p>}
          </div>
          {state.error && <FormMessage>{state.error}</FormMessage>}
          <div className="flex flex-wrap gap-3">
            <Button
              type="submit"
              variant="primary"
              disabled={
                pending ||
                currentCode.length !== CODE_LENGTH ||
                newCode.length !== CODE_LENGTH
              }
            >
              {pending ? 'Confirming…' : 'Confirm new email'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setStage('idle');
                setState({});
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}

// ── Password ─────────────────────────────────────────────────────────────────

function PasswordCard({
  hasPassword,
  email,
}: {
  hasPassword: boolean;
  email: string;
}) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [nonce, setNonce] = useState('');
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  const f = state.fieldErrors ?? {};
  const needsCode = state.step === 'reauth';

  return (
    <Card title={hasPassword ? 'Password' : 'Set a password'}>
      {!hasPassword && (
        <p className="text-sm text-muted">
          You sign in with Google or GitHub. Add a password to sign in with your
          email too.
        </p>
      )}
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await changePassword({
              current,
              next,
              confirm,
              nonce: needsCode ? nonce : undefined,
            });
            setState(r);
            if (r.fieldErrors?.nonce) setNonce('');
            if (r.notice && r.step !== 'reauth') {
              setCurrent('');
              setNext('');
              setConfirm('');
              setNonce('');
            }
          });
        }}
      >
        {hasPassword && (
          <Field
            id="current-password"
            label="Current password"
            error={f.current}
          >
            <PasswordField
              id="current-password"
              name="current"
              value={current}
              onChange={setCurrent}
              autoComplete="current-password"
              hasError={Boolean(f.current)}
            />
          </Field>
        )}
        <Field id="new-password" label="New password" error={f.next}>
          <PasswordField
            id="new-password"
            name="next"
            value={next}
            onChange={setNext}
            autoComplete="new-password"
            hasError={Boolean(f.next)}
            userInputs={[email.split('@')[0]]}
            meter
          />
        </Field>
        <Field
          id="confirm-password"
          label="Confirm new password"
          error={f.confirm}
        >
          <Input
            id="confirm-password"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            hasError={Boolean(f.confirm)}
          />
        </Field>
        {needsCode && (
          <div className="space-y-2">
            <OtpInput
              value={nonce}
              onChange={setNonce}
              name="nonce"
              label="Confirmation code"
              hasError={Boolean(f.nonce)}
              autoFocus
            />
            {f.nonce && <p className="text-sm text-danger">{f.nonce}</p>}
          </div>
        )}
        <Result state={state} />
        <Button
          type="submit"
          variant="secondary"
          disabled={
            pending ||
            !next ||
            !confirm ||
            (needsCode && nonce.length !== CODE_LENGTH)
          }
        >
          {pending
            ? 'Saving…'
            : hasPassword
              ? 'Change password'
              : 'Set password'}
        </Button>
      </form>
    </Card>
  );
}

// ── Linked providers ─────────────────────────────────────────────────────────

const PROVIDER_LABELS: Record<string, string> = {
  email: 'Email + password',
  google: 'Google',
  github: 'GitHub',
};

function ProvidersCard({
  providers,
  enabled,
}: {
  providers: string[];
  enabled: EnabledProviders;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const onlyOne = providers.length <= 1;

  function link(provider: OAuthProvider) {
    setError(null);
    if (!enabled[provider])
      return setError(`${PROVIDER_LABELS[provider]} sign-in isn't set up yet.`);
    start(async () => {
      const redirectTo = new URL('/auth/callback', window.location.origin);
      redirectTo.searchParams.set('next', '/settings');
      const { error: e } = await createClient().auth.linkIdentity({
        provider,
        options: { redirectTo: redirectTo.toString() },
      });
      if (e)
        setError(
          `Couldn't start linking ${PROVIDER_LABELS[provider]}. Try again.`
        );
    });
  }

  function unlink(provider: string) {
    setError(null);
    if (onlyOne)
      return setError(
        "That's your only way to sign in, so it can't be removed."
      );
    start(async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getUserIdentities();
      const identity = data?.identities.find((i) => i.provider === provider);
      if (!identity)
        return setError(
          'That sign-in method is already gone. Refresh the page.'
        );
      const { error: e } = await supabase.auth.unlinkIdentity(identity);
      if (e)
        return setError(
          `Couldn't remove ${PROVIDER_LABELS[provider]}. Try again.`
        );
      router.refresh();
    });
  }

  return (
    <Card title="Sign-in methods">
      <ul className="divide-y-2 divide-border border-2 border-border">
        {(['email', 'google', 'github'] as const).map((p) => {
          const linked = providers.includes(p);
          return (
            <li
              key={p}
              className="flex flex-wrap items-center justify-between gap-3 p-3"
            >
              <span className="text-sm text-text">
                {PROVIDER_LABELS[p]}{' '}
                <span
                  className={`font-mono text-xs ${linked ? 'text-green' : 'text-muted'}`}
                >
                  {linked ? '· linked' : '· not linked'}
                </span>
              </span>
              {p !== 'email' &&
                (linked ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={pending || onlyOne}
                    onClick={() => unlink(p)}
                  >
                    Unlink
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    onClick={() => link(p)}
                  >
                    Link
                  </Button>
                ))}
            </li>
          );
        })}
      </ul>
      {error && <FormMessage>{error}</FormMessage>}
    </Card>
  );
}

// ── Sessions + data ──────────────────────────────────────────────────────────

function SessionsAndDataCard() {
  const [pending, start] = useTransition();
  return (
    <Card title="Sessions and data">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() => start(() => signOut('global'))}
        >
          <LogOut /> {pending ? 'Signing out…' : 'Sign out everywhere'}
        </Button>
        <a
          href="/api/account/export"
          download
          className="press-down inline-flex h-10 items-center justify-center gap-2 border-2 border-border bg-elevated px-4 font-mono text-xs font-bold uppercase tracking-widest text-text [box-shadow:var(--shadow-brutal)] hover:border-cyan hover:text-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
        >
          <Download className="size-4" aria-hidden="true" /> Export my data
        </a>
      </div>
      <p className="text-xs text-muted">
        Signing out everywhere ends every session, including this one. The
        export is a JSON file with your profile, courses, progress, submissions,
        XP and snippets.
      </p>
    </Card>
  );
}

// ── Delete ───────────────────────────────────────────────────────────────────

function DeleteCard({
  username,
  ownsCourses,
  hasPassword,
}: {
  username: string;
  ownsCourses: boolean;
  hasPassword: boolean;
}) {
  const [confirm, setConfirm] = useState('');
  const [password, setPassword] = useState('');
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();

  return (
    <Card title="Delete account" danger>
      <p className="flex gap-2 text-sm text-text">
        <ShieldAlert
          className="mt-0.5 size-4 shrink-0 text-danger"
          aria-hidden="true"
        />
        This permanently deletes your account, progress, submissions, XP and
        snippets. It can&apos;t be undone.
      </p>
      {ownsCourses ? (
        <p className="text-sm text-muted">
          You own courses. Transfer or delete them first.
        </p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () =>
              setState(await deleteAccount({ confirm, password }))
            );
          }}
        >
          <Field
            id="delete-confirm"
            label={`Type ${username} to confirm`}
            error={state.fieldErrors?.confirm}
          >
            <Input
              id="delete-confirm"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              hasError={Boolean(state.fieldErrors?.confirm)}
            />
          </Field>
          {hasPassword ? (
            <Field
              id="delete-password"
              label="Your password"
              error={state.fieldErrors?.password}
            >
              <PasswordField
                id="delete-password"
                name="password"
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
                hasError={Boolean(state.fieldErrors?.password)}
              />
            </Field>
          ) : (
            <p className="text-xs text-muted">
              For your safety, this works only within 10 minutes of signing in.
            </p>
          )}
          {state.error && <FormMessage>{state.error}</FormMessage>}
          <Button
            type="submit"
            variant="danger"
            disabled={
              pending ||
              confirm.trim().toLowerCase() !== username.toLowerCase() ||
              (hasPassword && !password)
            }
          >
            {pending ? 'Deleting…' : 'Delete my account'}
          </Button>
        </form>
      )}
    </Card>
  );
}
