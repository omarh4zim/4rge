'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import type { EnabledProviders, OAuthProvider } from '@/lib/auth/providers';

const LABELS: Record<OAuthProvider, string> = {
  google: 'Google',
  github: 'GitHub',
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h6a5.1 5.1 0 0 1-2.2 3.4v2.8h3.6c2.1-1.9 3.2-4.8 3.2-8.2z"
      />
      <path
        fill="#34A853"
        d="M12 23c3 0 5.5-1 7.4-2.7l-3.6-2.8c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2v2.9A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.7 14c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V7H2a11 11 0 0 0 0 9.9L5.7 14z"
      />
      <path
        fill="#EA4335"
        d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2 7l3.7 2.9C6.6 7.4 9.1 5.4 12 5.4z"
      />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z" />
    </svg>
  );
}

export function OAuthButtons({
  enabled,
  next,
}: {
  enabled: EnabledProviders;
  next?: string;
}) {
  const [pending, setPending] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(provider: OAuthProvider) {
    setError(null);
    if (!enabled[provider]) {
      setError(
        `${LABELS[provider]} sign-in isn't set up yet. Use ${provider === 'github' ? 'Google' : 'GitHub'} or email for now.`
      );
      return;
    }
    setPending(provider);
    const redirectTo = new URL('/auth/callback', window.location.origin);
    if (next) redirectTo.searchParams.set('next', next);
    const { error: oauthError } = await createClient().auth.signInWithOAuth({
      provider,
      options: { redirectTo: redirectTo.toString() },
    });
    if (oauthError) {
      setPending(null);
      setError(`Couldn't reach ${LABELS[provider]}. Try again, or use email.`);
    }
    // On success the browser is already navigating away.
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3">
        {(['google', 'github'] as const).map((p) => (
          <Button
            key={p}
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            onClick={() => start(p)}
            disabled={pending !== null}
            aria-describedby={!enabled[p] ? `${p}-unavailable` : undefined}
          >
            {p === 'google' ? <GoogleMark /> : <GitHubMark />}
            {pending === p ? 'Redirecting…' : `Continue with ${LABELS[p]}`}
          </Button>
        ))}
      </div>
      {!enabled.github && (
        <p id="github-unavailable" className="sr-only">
          GitHub sign-in isn&apos;t set up yet.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="border-2 border-warning bg-warning/10 px-3 py-2 text-sm text-warning"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function OrDivider({ label = 'or with email' }: { label?: string }) {
  return (
    <div
      className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-muted"
      role="separator"
    >
      <span className="h-0.5 flex-1 bg-border" />
      {label}
      <span className="h-0.5 flex-1 bg-border" />
    </div>
  );
}
