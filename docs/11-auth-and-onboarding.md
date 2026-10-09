> v3 (2026-10-09): Google is the only OAuth provider; account types are student | teacher; onboarding is three steps (who you are → your name in class → class code for students). Teachers land on /teach, students on their class.

# 11 — Auth & Onboarding

One rule makes every path consistent: **the sign-up screen only creates credentials; onboarding completes the profile.** Email sign-ups and Google sign-ups both land in the same onboarding, and middleware refuses app access until `profiles.onboarded_at` is set. That makes a user without a username impossible by construction (no warning banners).

## Routes

| Route              | Purpose                                                            |
| ------------------ | ------------------------------------------------------------------ |
| `/login`           | Sign in                                                            |
| `/signup`          | Create credentials                                                 |
| `/verify`          | Enter the 8-digit email code                                       |
| `/forgot-password` | Request a reset code                                               |
| `/reset-password`  | Set a new password                                                 |
| `/auth/callback`   | OAuth + email-link return; exchanges code for session, then routes |
| `/onboarding`      | Profile wizard (required once per account)                         |

## `/login`

- **Identifier field** accepts email **or** username (one field, label "Email or username").
- Password with show/hide.
- Button: **Continue with Google**.
- "Forgot password?" link; "New here? Create an account" link.
- Username login: Supabase only signs in by email, so a server action resolves the identifier first: if it contains `@`, use it; otherwise call a service-role RPC `resolve_username_email(username)` and sign in server-side with `signInWithPassword`. Never return the email to the client.
- **One generic error** for every failure ("Wrong email/username or password"), so attackers can't probe which usernames exist.
- Rate limit: 5 attempts / 5 min per IP + identifier; then a short cool-down message.
- Unverified email → route to `/verify` with a resend option.
- The **demo bypass** button renders only when `NODE_ENV !== 'production'` **and** is checked server-side in the action it calls.

## `/signup` → `/verify` → `/onboarding`

Industry-standard, three screens, progress bar across all of them.

**1. Create account (`/signup`)**

- Google / GitHub buttons on top, divider, then email + password + confirm.
- Password rules: ≥10 characters, strength meter (zxcvbn-ts), block top common passwords; turn on Supabase leaked-password protection if the plan supports it.
- Checkbox: "I agree to the Terms and Privacy Policy" (links to real pages).
- Submit → `supabase.auth.signUp` → go to `/verify`.

**2. Verify email (`/verify`)**

- 8-digit code input (auto-advance, paste-friendly; codes expire after 10 min), "Resend code" with 60s cool-down.
- Use Supabase's email OTP: the confirmation email template shows `{{ .Token }}`; the page calls `verifyOtp`. The user never leaves the tab.
- **Blocker:** Supabase's built-in email only delivers to your project team and about 2 emails/hour. Real students will never receive the code until **custom SMTP** (Resend, Postmark, or similar) is configured. This is phase R2 work, not launch polish (see `docs/decisions/ADR-004-auth-email.md`).

**3. Onboarding (`/onboarding`)** — also where OAuth users land first

- **Step A · Who are you?** Three large cards: _Student_ ("I'm taking a class"), _Teacher_ ("I teach a class"), _Self-learner_ ("I'm learning on my own").
- **Step B · Profile.** Username (live availability check, suggestions if taken; OAuth users get a pre-filled suggestion from their GitHub handle or email), display name (pre-filled from OAuth), optional avatar (OAuth avatar pre-filled). Teachers also see optional "Institution".
- **Step C · First move** (depends on Step A):
  - Student → "Enter your class code" (6–8 chars, live check that shows the course name before joining) or "I'll do it later".
  - Self-learner → pick one public course to start (cards from the catalog) or "Just explore".
  - Teacher → "Create your first course" (goes to `/teach/new`) or "Explore first".
- **Finish** sets `onboarded_at` and redirects: teacher → `/teach`, everyone else → `/dashboard` (or straight into the first lesson if they picked a course).

## Username rules

- 3–20 chars, `a–z 0–9 _`, must start with a letter, stored lowercase, unique (unique index on `lower(username)`).
- Reserved list: `admin, api, teach, faculty, login, signup, settings, sandbox, s, u, courses, live, support, root, 4rge`, and so on.
- Changeable in Settings at most once per 30 days (keeps profile links stable). Picking the first username in onboarding doesn't start the clock. Enforced in the DB (trigger `guard_profile_update`), along with the reserved list; the app mirrors both for inline errors.

## Forgot / reset password

`/forgot-password` → email field → always shows "If that account exists, we sent a code" (no account enumeration) → `/reset-password` with 8-digit recovery code + new password + confirm → signed in → `/dashboard`.

## Middleware gates (server-side, in order)

1. Public routes: `/`, `/about`, `/changelog`, `/terms`, `/privacy`, `/courses` (catalog view only), `/s/[slug]` (shared snippets), `/u/[username]` (public profiles), auth routes.
2. No session → `/login?next=…`.
3. Session but email not confirmed → `/verify`.
4. Session but `onboarded_at` is null → `/onboarding`.
5. `/teach/**` requires `account_type = 'teacher'`; otherwise redirect to `/dashboard`. **Every teach page and API route re-checks ownership of the specific course** (middleware is a convenience, not the security boundary; RLS is).
6. `/admin/**` requires `is_admin = true`.

## Account type changes

Settings → "Account type": student ↔ self-learner freely. Becoming a teacher unlocks Teach. A teacher who owns courses can't switch away until they archive or transfer them.

## Account settings (same phase)

Change password (current password required; with Supabase _secure password change_ on, a session older than 24 h must also enter an emailed reauthentication code), link/unlink Google & GitHub (Supabase identity linking), change email (re-verify), sign out everywhere, export my data (JSON), delete account (type username **and** reauthenticate: your password, or for Google/GitHub-only accounts a sign-in within the last 10 minutes; teacher courses must be archived or transferred first).

## Acceptance checks

- Email sign-up → code → onboarding (Student + valid code) → dashboard shows that course.
- Google sign-up → onboarding (username pre-suggested) → dashboard. No path reaches `/dashboard` without a username.
- Login by username and by email both work; a wrong username and a wrong password show the same message.
- Forgot password end-to-end with a real inbox (custom SMTP on).
- Student account opening `/teach` → redirected. Teacher A opening Teacher B's course URL → 404, not a permission page that confirms it exists.
