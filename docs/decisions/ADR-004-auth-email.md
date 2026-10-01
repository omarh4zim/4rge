# ADR 004: Auth email (8-digit OTP over custom SMTP)

**Status:** Accepted (R0, 2026-09-29). Set up in R2.
**Supersedes:** nothing. Implements the email half of `11-auth-and-onboarding.md`.

## Context

- Sign-up, password reset and email change all depend on email delivery. Doc 11 wants a code the user types into the same tab (`/verify`, `/reset-password`), not a magic link that opens a new tab or lands in another browser (common on school PCs and phones).
- Supabase's built-in email sender only delivers to project team members, at about 2 emails/hour (07-security). With it, a real student never gets a code, so sign-up simply doesn't work for real users.
- Today the app uses `signUp` with `emailRedirectTo` (link flow, `app/actions/auth.ts:26-32`) and has no custom SMTP. See `docs/verification/R0/current-state.md` §1.
- A class signs up **together**: 30–80 students within a few minutes of the teacher saying "go". Any hourly send cap has to allow for that burst.

## Decision

1. **Email OTP through Supabase Auth, no magic links.**
   - Every template renders `{{ .Token }}` (8 digits) and no `{{ .ConfirmationURL }}`: Confirm signup, Reset password, Change email address, Reauthentication. The app calls `supabase.auth.verifyOtp({ email, token, type })` with `type` = `'signup'`, `'recovery'` or `'email_change'`.
   - Resend uses `supabase.auth.resend({ type: 'signup', email })`, with a 60 s client cool-down that matches Supabase's per-address send frequency.
   - OAuth (Google/GitHub) doesn't use email codes. OAuth users still go through `/onboarding`.
2. **Custom SMTP provider: Resend**, on a subdomain we own (e.g. `mail.4rge.dev`), with SPF, DKIM and a DMARC record (`p=none` at first, then `quarantine`).
   - Why Resend: plain SMTP credentials Supabase accepts directly; a free tier that covers development and a first class; fast domain verification.
   - Switch to **Postmark** if a real-inbox test shows university mail servers (Outlook/Exchange) spam-folder or delay the codes. Postmark's transactional-only reputation is the usual answer to that. Switching is only an SMTP credential swap in the Supabase dashboard; no code changes.
   - Check the current pricing and free limits for both on the day of setup. They change, and this ADR doesn't record numbers that may be stale.
3. **Supabase Auth settings** (dashboard, per project; 09-deployment):
   - Confirm email **on**; Secure email change **on** (codes to both addresses).
   - Email OTP length **8**; OTP expiry **10 min** (changed 2026-10-02 from 6 digits / 15 min: Supabase's verify endpoint is callable directly, so the code space and lifetime are the real brake on guessing; see 07). The app reads both from `lib/auth/codes.ts`, which must match.
   - Secure password change **on** (changed 2026-10-02): an old session needs the Reauthentication-template code to change the password.
   - Email send rate limit: raise it from the custom-SMTP default to **≥ 150/hour** so a whole class can sign up at once. Watch provider bounces after the first class.
   - Leaked-password protection **on** if the plan includes it (doc 11).
4. **Local and CI testing:**
   - `supabase start` runs a local mail catcher (Mailpit/Inbucket). Playwright reads the 8-digit code from its HTTP API, so R2 e2e tests cover sign-up and reset with no external service.
   - The real-inbox test (a Gmail and a university address) runs once SMTP is live and is recorded in the R2 report.
5. **Account enumeration** (07-security):
   - `/forgot-password` always answers "If that account exists, we sent a code".
   - Sign-up for an existing email shows the same "check your inbox" screen, because Supabase returns an obfuscated user in that case.
   - Login failures use one generic message (doc 11).

## Interim setup before we own a domain (R2, 2026-10-01)

There's no domain yet, so the dev project sends codes through **Gmail SMTP with an app password** (`smtp.gmail.com:465`, sender = the owner's Gmail address). Resend's test sender was rejected because it delivers only to the Resend account's own address, so no second test account could receive codes.

- Good for: testing sign-up, reset and email change with real inboxes (use `+alias` addresses for extra accounts).
- Not for real students: the personal address is the visible sender, Gmail caps sending at about 500/day, and deliverability to university servers is unknown.
- When a domain exists: switch the SMTP settings to Resend as described above (no code change), raise the email rate limit to ≥ 150/hour, delete the Gmail app password, and run the real-inbox test again with a university address.

## Consequences

- 👤 **Needs the human in R2:** a domain whose DNS they control, a Resend account, and SMTP credentials pasted into Supabase → Auth → SMTP. Plus the templates Claude Code writes, pasted into Supabase → Auth → Email Templates. Until then the app works locally (mail catcher) and for project-team addresses only.
- Templates live in the repo (`supabase/templates/*.html`, referenced from `supabase/config.toml` for local) so they're reviewed like code. The hosted project needs them pasted manually. The dev and prod projects must be kept in sync by hand, and that's on the 09 launch checklist.
- The link-based `emailRedirectTo` flow and the `/api/auth/callback` duplicate route are removed in R2. `/auth/callback` stays for OAuth only.
- Deliverability now depends on DNS records. If SPF/DKIM break, sign-ups silently stop. R9.3 adds an uptime/synthetic check for "sign-up email arrives".

## Alternatives considered

- **Magic links:** they open in a different browser or device from the one signing up (school PCs, in-app mail viewers), which breaks the single-tab wizard in doc 11. Rejected.
- **Built-in Supabase email:** can't reach real users (see Context). Rejected.
- **Sending mail ourselves (Auth hook → our own API → provider API):** more control over templates and logs, but more code and another secret to guard. Revisit only if SMTP templates become too limiting.
