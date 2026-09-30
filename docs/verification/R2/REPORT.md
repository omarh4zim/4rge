# R2 report

Branch `rebuild`, 2026-10-01. Phase R2 = auth & onboarding (doc 11). All evidence was produced against the **local** Supabase stack (`supabase start`). The new migration is **not yet pushed to dev**: that needs your "push".

| Commit    | Summary                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------- |
| `d0a7df4` | fix(copy): drop misleading AST-parsing claims (`app/page.tsx`, `/login`, `TerminalOutput.tsx`)          |
| `18c0502` | refactor(auth): single OAuth callback (`/api/auth/callback` deleted), v1 teacher invites removed        |
| `b23a64b` | feat(db): rate-limit store, join-code guessing limit inside the RPCs, username/onboarding rules + pgTAP |
| `c4b9a27` | feat(auth): shared auth lib (gates, rate limits, zod schemas, zxcvbn, usernames) + unit tests           |
| `2c85f77` | feat(auth): two-column auth layout and `/login` redesign                                                |
| `f2b01ab` | feat(auth): `/signup` → `/verify` with 6-digit codes                                                    |
| `cb7fc9e` | feat(auth): doc 11 gates in the proxy and the `(app)` layout; username banner removed                   |
| `eeb9c73` | feat(onboarding): three-step wizard shared by email and OAuth                                           |
| `b990894` | feat(auth): forgot/reset password                                                                       |
| `719f4f6` | feat(settings): Settings → Account                                                                      |
| `0af65aa` | feat(legal): `/terms`, `/privacy`                                                                       |
| `7c2d453` | docs: Supabase Auth checklist (09), interim Gmail SMTP (ADR-004), limit keys (07)                       |
| `2927c22` | test(e2e): Playwright runs its own server on :3100 against the local stack                              |
| `2be5434` | test(e2e): screenshots; dashboard fits 360 px                                                           |
| `b2520b4` | fix(security): GET join-code oracle closed + other security-review findings                             |
| `ed07602` | test(e2e): 375 px screenshots                                                                           |
| `8e09d1e` | fix(r2): first verifier's findings (e2e cleanup, teacher OAuth home, avatar upload)                     |
| (this)    | report, evidence, changelog                                                                             |

## Done (each DoD item → evidence)

Static checks: `01-unit.txt`, `02-pgtap-after-e2e.txt` (149/149, run straight after the e2e suite), `03-e2e.txt` (24/24), `04-tsc.txt`, `05-lint.txt`. Screenshots: `NN-name-{1440,375,360}.png`. All 26 screens were checked for horizontal scroll at 360 px; none scroll.

| DoD item (REBUILD-PLAN R2 / doc 11)                                                                      | Evidence                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/login`: email-or-username, Google, GitHub, forgot link                                                 | `app/(auth)/login/page.tsx`; `01-login-*`, `27-login-375`                                                                                                                 |
| Username login resolved server-side, email never sent to client                                          | `app/actions/auth.ts` `signIn` → `resolve_username_email` (service role); e2e "login by username and by email both work"                                                  |
| One generic error                                                                                        | e2e "wrong username and wrong password show the same message"; `02-login-error-*`                                                                                         |
| Login rate limit 5 / 5 min per IP + identifier                                                           | e2e "5 failed logins … cool-down"; `03-login-rate-limited-*`                                                                                                              |
| Dev bypass: dev-only render **and** server-side refusal                                                  | `login/page.tsx` (NODE_ENV check), `auth.ts` `devSignIn` (refuses in production); credentials only in server env                                                          |
| Unverified email → `/verify` with a resend                                                               | e2e "an unconfirmed account is sent to /verify with a fresh code"                                                                                                         |
| `/signup` → `/verify` (6-digit) → `/onboarding`, progress bar                                            | e2e "email sign-up → 6-digit code → onboarding", "a wrong code …"; `05`–`10`, `12`                                                                                        |
| Password ≥10, strength meter, common passwords blocked, Terms checkbox                                   | `lib/auth/password.ts` (+ unit tests), server re-check; e2e "sign-up validates inline"; `06`, `07`                                                                        |
| Onboarding A/B/C for all three types, live username check + suggestions, class-code preview              | e2e: student+code → dashboard shows the course; wrong code; taken username → suggestions; self-learner; teacher → `/teach`; `15`–`19`, `24`, `25`, `30`                   |
| No path reaches the app without a username / onboarding                                                  | gates (`lib/auth/gates.ts` + unit tests), proxy, `(app)` layout re-check, DB check + trigger (pgTAP `06_auth`); e2e "a new account can't reach the app before onboarding" |
| Forgot / reset, no enumeration                                                                           | e2e "forgot → reset … sign in with the new one", "unknown email looks the same and sends nothing"; `11`, `13`, `14`                                                       |
| `/auth/callback` routing                                                                                 | single route, `safeNext` (unit-tested open-redirect cases), not-onboarded → `/onboarding`, teacher → `/teach`; `04-login-oauth-error`                                     |
| Gates in doc 11 order                                                                                    | `__tests__/auth-gates.test.ts` (each gate, in order)                                                                                                                      |
| Student opening `/teach` → redirected                                                                    | e2e "teacher: onboarding lands on /teach; a student is bounced from /teach"                                                                                               |
| Settings → Account: password, providers, email change, account type, sign out everywhere, export, delete | `settings-account.spec.ts` 8/8 (not provider linking; see below); `21`, `31`                                                                                              |
| `/terms`, `/privacy`                                                                                     | `22`, `23`                                                                                                                                                                |
| Join-code limit (10/hour/user, per doc 07)                                                               | inside `preview_/join_course_by_code` (clients can call them directly); pgTAP `06_auth`; e2e "join-code guessing is limited …"                                            |
| Duplicate callbacks, "Analyzing AST…" copy                                                               | `18c0502`, `d0a7df4`                                                                                                                                                      |
| Email flows via the local mail catcher                                                                   | every code in e2e is read from Mailpit (`e2e/helpers/mailpit.ts`)                                                                                                         |

Negative checks (the forbidden thing fails):

- pgTAP `06_auth` covers: an 11th wrong code is refused even for a valid code; a PostgREST GET (read-only) gets the same refusal for valid and wrong codes; `anon`/`authenticated` can't call `check_rate_limit` or read the hit log; reserved names, a second username change within 30 days, back-dating `username_changed_at`, clearing `onboarded_at`/username, and off-site avatar URLs are all rejected.
- The GET oracle was also probed live with a real user JWT: GET → `405 25006 "call this with POST"` for both valid and wrong codes; POST still works.

## Not done / blocked (why, and what the human needs to do)

| Item                                                                     | Why                                                                                                                                                                                                                                      | 👤 What you do                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Doc 11: **Google sign-up → onboarding → dashboard**                      | Google OAuth can't be automated locally; it needs the dev project                                                                                                                                                                        | After the dev push (below): sign up with Google on `localhost:3000` against dev, and check that the username is pre-suggested and you land on the dashboard. I'll then add the screenshot.                                                         |
| Doc 11: **forgot password with a real inbox**, plus a real-inbox sign-up | Needs custom SMTP on dev                                                                                                                                                                                                                 | Set up Gmail SMTP (steps below), then run sign-up and reset with `your-address+test1@gmail.com`.                                                                                                                                                   |
| **GitHub** sign-in/link                                                  | GitHub OAuth app not created yet (blocked on you, as agreed)                                                                                                                                                                             | GitHub → Developer settings → OAuth Apps → New; callback `https://fpwbsfaprhcmmvvcgnwy.supabase.co/auth/v1/callback`; paste the Client ID and secret into Supabase → Sign In / Providers → GitHub. The button already explains "isn't set up yet". |
| Link/unlink Google & GitHub in Settings                                  | Needs OAuth on dev                                                                                                                                                                                                                       | Same as the Google item.                                                                                                                                                                                                                           |
| **Migration `20260930203058_r2_auth.sql` on dev**                        | Needs your "push" (CLAUDE.md)                                                                                                                                                                                                            | Say "push". `supabase db push --linked --dry-run` shows it's the only pending migration.                                                                                                                                                           |
| Class-burst risk (Supabase per-IP auth limits)                           | Every auth call comes from one server IP; measuring it needs dev plus many accounts                                                                                                                                                      | Decide whether to raise _sign-in/sign-up_ limits on dev (09); keep _token verifications_ low (07).                                                                                                                                                 |
| `pnpm lint` / `tsc` green                                                | 60 lint errors and 5 tsc errors, **all in v1 files R2 didn't touch** (`05-lint.txt`, `04-tsc.txt`): the local runner (`lib/runner/*`, removed in R4/R5), `FlutterLitePreview`, the quest workspace, `QuestMap`, faculty pages, `spikes/` | Nothing now. They go away with R3–R5. Say if you want a lint-only cleanup commit sooner.                                                                                                                                                           |

Gmail SMTP for dev (no domain yet), per ADR-004 §Interim and 09 §Supabase Auth dashboard settings:

1. Turn on 2-Step Verification in your Google account, then create an app password at myaccount.google.com/apppasswords.
2. Supabase → Authentication → Emails → SMTP: host `smtp.gmail.com`, port `465`, user and sender `your-address@gmail.com`, sender name `4RGE`, password = the app password, minimum interval `60`.
3. Rate limits: set emails/hour to `100`.
4. Sign In / Providers → Email: confirm email **on**, secure email change **on**, OTP expiry `900`, OTP length `6`, minimum password `10`. Also turn **Allow manual linking** on.
5. Templates: paste `supabase/templates/*.html` (the subjects are in `supabase/config.toml`).
6. URL configuration: Site URL `http://localhost:3000`, plus the redirect URLs `http://localhost:3000/auth/callback` and `http://127.0.0.1:3000/auth/callback`.

When you have a domain: switch SMTP to Resend (`smtp.resend.com:465`, user `resend`, API key), verify SPF/DKIM/DMARC, raise emails/hour to ≥150, delete the Gmail app password, re-test with a university inbox, and update the site and redirect URLs. No code changes needed.

## Deviations from the plan (what and why)

- **Join-code limit lives in the DB RPCs, not the API layer.** Both RPCs are callable straight from the browser. An unknown code now returns 0 rows (a raise would roll back the recorded attempt), and read-only (GET) calls are refused. Docs 06/07 were updated. (Approved in the plan.)
- **Rate limits use Postgres** (`private.rate_limit_hits` + service-role `check_rate_limit`, with a per-key advisory lock) instead of Upstash. No new service. Doc 09 was updated.
- **Deferred, recorded in REBUILD-PLAN:** public `/courses` catalog → R3; Teacher A → Teacher B's course 404 → R6 (no `/teach/[id]` yet). `/teach` is a placeholder with its own server-side teacher check.
- **Dashboard:** only the banner was removed and a "Your courses" list (v2 enrollments) added. The rest still reads v1 shapes until R3.
- **Teacher invites** (`/invite/teacher`) removed: v2 teacher type is self-selected (doc 07).
- **Avatar rule:** a profile photo must be uploaded to the user's own storage folder or come from Google/GitHub (DB trigger). Settings now uses the upload picker instead of a URL field.
- **e2e infrastructure:** Playwright starts its own server on :3100 with the local-stack env (never the dev project in `.env.local`). Each worker sends its own `x-forwarded-for` so repeated runs don't trip the per-IP limits. A global teardown deletes e2e data so pgTAP stays green.

Security review (`security-reviewer`), fixed in `b2520b4`:

- **HIGH:** unlimited join-code guessing via PostgREST GET.
- **MEDIUM:** limiter race; unchecked client-writable profile fields.
- **LOW:** `/dev/ui` in production.

Open (your call, not blocking R2):

- **Supabase Auth endpoints are callable directly.** Anyone can hit signup/recover/resend/verify with the public key, which bypasses the app's per-email limits and could burn the email quota. Suggest Turnstile CAPTCHA in Supabase, and possibly 8-digit codes with a ~10 min expiry.
- **Password changes and deletion.** "Secure password change" is off, so a stolen session can change the password directly; delete-account needs only the username. Suggest reauthentication.
- **Other hardening:** add `import 'server-only'` to the admin client (needs the `server-only` package); count a per-account login key after username→email resolution; delay reuse of released usernames; rotate the migrated `CSC311` join code before real use (R1 data).
- **Out of R2 scope but live today (R0 findings, fixed in R4/R5):** `/api/compile` and `/api/quests/[id]/submit` run Flutter/Dart inside the Next.js process, which breaks non-negotiable 1, and `FlutterLitePreview` is still reachable. Don't deploy anywhere with a Dart/Flutter SDK installed until then.
- **Copy:** the auth brand panel's example terminal describes the real compiler and grader (R4/R5), which aren't live yet.

## Verifier subagent verdict (pasted, unedited)

(pending second run)

## How to check it yourself

1. `supabase start`, then `PW_CHANNEL=chrome pnpm exec playwright test` (stop `pnpm dev` first). Expect 24 passed; `supabase test db` should then show 149 passed.
2. Run `pnpm dev` with the local stack env (see the top of `e2e/helpers/env.ts` for the local keys) and sign up at `/signup`. Read the code in Mailpit at http://127.0.0.1:54324, then walk through onboarding as a Student with a class code.
3. Try `/dashboard` in a fresh private window: you land on `/login?next=%2Fdashboard`. Get your password wrong 6 times: the 6th shows the cool-down.
4. Open Settings → Account: change your password, try to change your username twice, and export your data.
5. Look through `docs/verification/R2/*.png`, especially `03`, `09`, `16`, `18`, `19` and `31` (error states) at 360 px.
