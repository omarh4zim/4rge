# R0 report

Branch `rebuild`, 2026-09-29.

| Commit        | Summary                                 |
| ------------- | --------------------------------------- |
| `622d46e`     | chore: baseline import (on `main`)      |
| `be9cab4`     | docs(r0): current-state audit           |
| `ecc1ebd`     | docs(adr): ADR-004                      |
| `352ac17`     | spike(r0): compile + hot reload proof   |
| `cf2212f`     | docs(adr): ADR-003                      |
| `b18641d`     | test(r0): foreign-origin negative check |
| (this commit) | report and verifier follow-ups          |

## Done (each DoD item → evidence)

| DoD item                             | Evidence                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Branch `rebuild`                     | `git branch` → `* rebuild`, based on baseline `622d46e` on `main`                                                                                                                                                                                                                                                                                                                |
| Current-state doc complete           | `docs/verification/R0/current-state.md`: 15 pages, 6 route handlers and 2 server actions (§1); 8 tables with every policy, function and trigger, plus migration drift and why they won't apply to a fresh DB (§2); where preview/compile/grading run, with file + function (§3); file:line for every item R0.1 lists (§4); secrets and other findings (§5); baseline checks (§6) |
| Compile spike: service runs pinned   | `docker ps` → `4rge/dart-services:8f0ff6e-3.47.5`. `GET /api/v3/version` → Dart 3.13.4, Flutter 3.47.5, engine `af7e796e…`                                                                                                                                                                                                                                                       |
| App renders                          | `01-counter-running.png`                                                                                                                                                                                                                                                                                                                                                         |
| Hot reload keeps the counter         | `02-counter-3-before-reload.png` (3, "Before reload") → `03-after-reload-counter-still-3.png` (3, "After reload") → `04-console-postmessage.png` (the next tap prints `count=4`, asserted in `run-spike.mjs`)                                                                                                                                                                    |
| Console output via `postMessage`     | `04-console-postmessage.png`; parent checks source/origin (`parent/index.html`), frame checks the parent origin (`frame/frame.js`)                                                                                                                                                                                                                                               |
| Compile error without a white screen | `05-syntax-error.png`: HTTP 400, `main.dart:26:26: Error: Expected ';' after this.`, the phone keeps the last good app                                                                                                                                                                                                                                                           |
| Latency, memory, image size          | `spikes/r0-compile/RESULTS.md`: warm compile median 726 ms, reload median 655 ms, cold compile 1.6 s, start-up 21 s, peak 1609 MiB, image 0.87 GB compressed / 3.75 GB on disk                                                                                                                                                                                                   |
| ADR-003                              | `docs/decisions/ADR-003-compile-service.md`: pin, endpoints, frame protocol, numbers, Fly vs Cloud Run with costs, consequences for R4. ADR-001 marked superseded                                                                                                                                                                                                                |
| ADR-004                              | `docs/decisions/ADR-004-auth-email.md`: 6-digit OTP templates + `verifyOtp`, Resend SMTP (Postmark fallback), Auth settings sized for a whole class, local mail-catcher testing                                                                                                                                                                                                  |
| Negative check (frame security)      | `07-foreign-origin-ignored.png` + `node spikes/r0-compile/negative-origin.mjs` → `readyReceived:false, appStarted:false, frameMessages:[]` → `PASS (frame ignored foreign parent)`                                                                                                                                                                                               |

**Static checks after R0.** R0 changed no app code; the only change outside `docs/` and `spikes/` is the CLAUDE.md Commands section.

- `pnpm lint`: ✖ 6266 problems (2513 errors, 3753 warnings).
  - Errors are identical to the baseline.
  - The +89 warnings are all in the vendored spike JS (`frame/flutter.js`, `frame/require.js`) plus one in `frame/frame.js`.
- `pnpm exec tsc --noEmit`: 12 errors, identical to the baseline.
- `pnpm test`: Test Files 3 passed (3), Tests 11 passed (11). The baseline's single failure was a 20 s timeout in `test-runner.test.ts`; it passed this time, so it's flaky rather than broken.
- The spike driver was re-run on the committed files and gave the same results.

## Not done / blocked

- 👤 **Rotate the Supabase service_role key.** It was hardcoded in `scratch_update.ts`, `scratch_update2.ts` and `scratch_update3.ts` (project `fpwbsfaprh…`). The files are gitignored and were never committed, but the key must be treated as leaked.
- **Live dev DB not audited.** No Supabase CLI is installed, and the MCP wasn't used. The RLS audit covers the migration files only. The code already shows drift (`user_achievements`, `user_role`, `xp_events.amount`). 👤 Install the Supabase CLI before R1.
- **Email delivery not proven.** R0's goal line mentions it, but the DoD only asks for ADR-004. The mail-catcher and real-inbox tests happen in R2, after SMTP is set up.
- **Cloud Run cost unconfirmed.** It was estimated from third-party rate trackers because Google's pricing page didn't render. Fly's price is from its own docs. Confirm in the GCP calculator only if you prefer Cloud Run.

## Deviations from the plan

1. **Pin = commit + Flutter version.** dart-lang/dart-pad publishes no release tags. The pin is dart-pad commit `8f0ff6e` plus Flutter **3.47.5**. You approved this during the session. `REBUILD-PLAN.md` R0.2/R0.3/R4.1, doc 13 §1 and doc 01 were reworded to match (commit `cf2212f`). The verifier asks you to confirm this change to the plan text.
2. **Baseline committed with `--no-verify`, once.** The repo had no commits, and the pre-commit ESLint hook fails on existing code. You approved it. Every later commit went through the hooks.
3. **Docs aligned on SMTP timing.** Doc 11 said SMTP was R1 work; it now says R2, matching REBUILD-PLAN and doc 01. You approved this.
4. **Build changes forced by a ~50–85 KB/s link with drops:**
   - shallow clone of the Flutter tag instead of upstream's full `stable` history;
   - `BOT=true` in the base image, to skip flutter's `git fetch --tags` update check;
   - a resumable download mirror (`storage-mirror.mjs`) for the Dart SDK.
     None of these change what runs. The server reports the pinned versions.
5. **Playwright used the installed Edge 154** (`channel: 'msedge'`) because Playwright's bundled Chromium isn't downloaded.
6. **Verifier run as a general-purpose agent.** The `verifier` agent type isn't registered in this session, so a general-purpose agent got `.claude/agents/verifier.md` word for word plus "R0", and nothing about the work.
7. **Hosting is a recommendation, not a done deal.** ADR-003 recommends Fly `performance-2x` 4 GB (≈ $58/month always-on) over Cloud Run (≈ $150/month at min-instances = 1, unconfirmed). The final choice is yours at R4, when billing is set up.

## Verifier subagent verdict (pasted, unedited)

```
VERDICT R0: PASS
| DoD item | PASS/FAIL | Evidence (file:line, command output, screenshot) |
|---|---|---|
| R0.1 Branch `rebuild` exists | PASS | `git branch` shows `* rebuild`. It has 5 R0 commits on top of baseline `622d46e`. |
| R0.1 current-state doc: every route | PASS | `docs/verification/R0/current-state.md:13-44` lists 15 pages, 6 route handlers and 2 actions. Glob of `app/**/{page.tsx,route.ts}` returns exactly those 21 files. The doc also notes the missing `/sandbox` page. |
| R0.1 every table + RLS policy | PASS (migration files only) | `current-state.md:52-61` covers 8 tables with their policies, the functions/triggers at `:63-67`, and drift at `:77-83`. The live dev DB was not checked because there is no Supabase CLI; the doc says so at `:50`. Spot-checked `enrollment_checkpoint.sql:55` (`UNIQUE (user_id)`) and `:72-79` (CSC311 seed): both correct. |
| R0.1 where preview/compile/grading run (file + function) | PASS | `current-state.md:89-107`. Verified in code: `lib/runner/flutter-compiler.ts:15,23` spawns `flutter create`/`flutter build web` in-process; `FlutterLitePreview.tsx:152-156` iframe has `allow-scripts allow-same-origin`; `submit/route.ts:24-29` has the `x-test-bypass`; `:48` routes grading by module name / string match; `:113-121` inserts a hardcoded 20 XP into `xp_events`. All match the doc. |
| R0.1 occurrence checklist (FlutterLite, regex/AST, CSC311, classes, UNIQUE, username banner, demo bypass) | PASS (minor gaps, see findings) | `current-state.md:113-121`. Verified: `AuthCard.tsx:231-257` demo bypass (demo1234 vs password123); `dashboard/page.tsx:198-210` username banner; `FlutterLitePreview.tsx:19` `includes('runApp')`. A CSC311 grep matches the doc exactly (`app/page.tsx:402`, `seed-csc311.ts`, `enrollment_checkpoint.sql:72-77`). |
| R0.2 dart-pad pinned commit + exact Flutter, dart_services in Docker | PASS | `docker ps`: `r0-dart-services 4rge/dart-services:8f0ff6e-3.47.5`. Live `GET :8080/api/v3/version`: Dart 3.13.4, Flutter 3.47.5, engine af7e796e…. `spikes/r0-compile/flutter.Dockerfile` pins the tag. |
| R0.2 full-compile + hot-reload endpoints work | PASS | I ran them myself against :8080. `compileNewDDC` returned 200 in 766 ms (26.8 KB plus deltaDill). `compileNewDDCReload` with that deltaDill returned 200 in 642 ms. A syntax error returned 400 with `main.dart:1:8: Error: Expected ';'`. Spike wiring: `parent/index.html:190-211`. |
| R0.2 frame bootstrap port: app renders | PASS | `01-counter-running.png` shows the Counter at 0 in the sandboxed frame and `compileNewDDC → HTTP 200`. The frame is `sandbox="allow-scripts"` on :5200 (`parent/index.html:40`). |
| R0.2 hot reload keeps counter value (before/after screenshots) | PASS | `02-counter-3-before-reload.png`: "Before reload", counter 3, console count=1..3. `03-after-reload-counter-still-3.png`: "After reload", counter still 3, `compileNewDDCReload → 200`. `04-console-postmessage.png`: the next tap prints count=4, not 1. The driver asserts this at `run-spike.mjs:79-80`. |
| R0.2 console via postMessage | PASS | `04-console-postmessage.png` shows the stdout lines. Parent checks source and origin at `parent/index.html:112`; frame checks the parent origin at `frame/frame.js:23,25`. `07-foreign-origin-ignored.png` plus `negative-origin.mjs` show a foreign parent is ignored (blank frame, no output). |
| R0.2 cold/warm latency, memory, image size recorded | PASS | `spikes/r0-compile/RESULTS.md:43-56`: cold 1611 ms; warm median 726 ms; reload median 655 ms; startup 21 s; peak 1609 MiB; 0.87 GB / 3.75 GB. These were not re-measured by me. My live calls (766 / 642 ms) are consistent with them. |
| R0.3 ADR-003 (pin, endpoints, Cloud Run vs Fly, memory, cost) | PASS | `docs/decisions/ADR-003-compile-service.md:17-29` pin; `:31-47` endpoints; `:61-63,78-87` hosting and cost; `:65-76` memory. ADR-001 is marked superseded (`ADR-001-preview.md:3`). BSD notice is in `docs/THIRD_PARTY.md:5-11` and `spikes/r0-compile/DARTPAD_LICENSE`. |
| R0.3 ADR-004 (email OTP via custom SMTP) | PASS | `docs/decisions/ADR-004-auth-email.md:15-35` covers OTP templates, Resend SMTP (Postmark fallback), rate limit ≥150/h, 15 min expiry, mail-catcher e2e and enumeration handling. |
| "No feature code" in R0 | PASS | `git diff --name-only 622d46e..HEAD` touches only `docs/`, `spikes/` and a `CLAUDE.md` commands note. No `app/`, `lib/`, `components/` or `supabase/` changes. |

Findings outside the DoD
- high, `scratch_update*.ts:5` (`current-state.md:127`): a service_role JWT was hardcoded, and rotation is still pending with the human. It's gitignored, but the key must be treated as leaked until rotated.
- medium, `docs/REBUILD-PLAN.md:20-21,67` (commit cf2212f): the phase's own task text was rewritten during R0 from "pinned release tag" to "pinned commit + Flutter version". That's a sensible change, but the spec being verified was changed by the implementer, so the human should confirm it.
- low, `current-state.md:115`: the FlutterLite list leaves out `docs/agents/runner-engineer.md:14`, `docs/agents/README.md:10`, `.agents/rules/runner-engineer.md:14`, `.agents/rules/README.md:10` and `docs/skills/write-quest.md:15`. These still tell agents to "grow FlutterLite".
- low, `spikes/r0-compile/RESULTS.md:31-39`: the recorded driver output (compileNewDDC 883 ms, reload 899 ms) doesn't match the timings in the committed screenshots (1201 ms / 799 ms). The screenshots come from a different run than the logged output.
- low, `docs/verification/R0/01-06*.png`: the FAB icon renders as a box because the font assets are missing. `RESULTS.md:60` acknowledges it and defers it to R4.
- low, `ADR-003-compile-service.md:83-84`: the Cloud Run cost comes from third-party trackers and isn't confirmed. The ADR says so.
- low: the plan's R0 goal says to prove email delivery, but only ADR-004 exists and nothing was sent. That's acceptable because the DoD only requires the ADR, but the real-inbox test is deferred to R2.
- low, working tree: the `.agents/skills/*` deletions are uncommitted and `.agents/rules/gemini-scope.md` is untracked. Neither is part of the R0 commits.
- note: I did not re-run `run-spike.mjs` or `negative-origin.mjs`, because both overwrite the committed screenshots in `docs/verification/R0/`. Instead I checked the running service directly with Node fetch calls. I did not re-run the baseline lint/tsc/test in `current-state.md:142-149`, because R0 changes no app code.
```

Follow-ups done after the verdict (in the same commit as this report):

- Added the five missing FlutterLite guidance files to `current-state.md` §4.
- `RESULTS.md` now says the screenshots come from the second run and gives that run's numbers.

The other findings stay as recorded:

- the key rotation and the plan-text change need you;
- the icon font and the Cloud Run pricing are R4 items;
- email delivery is tested in R2;
- the `.agents/` changes aren't mine (see below).

**Outside R0:** during the session, `.agents/skills/*` was deleted in the working tree and `.agents/rules/gemini-scope.md` appeared. I didn't make either change, and both are left uncommitted for you to decide.

## How to check it yourself

1. Open `docs/verification/R0/02-counter-3-before-reload.png`, then `03-after-reload-counter-still-3.png`. The title changes and the counter stays at 3. `04-console-postmessage.png` shows `count=4` after one more tap.
2. Skim `docs/verification/R0/current-state.md` §2 (RLS) and §3 (where things run). These drive R1 and R4.
3. Read the "Why Fly over Cloud Run" section of `docs/decisions/ADR-003-compile-service.md` and decide on hosting before R4.
4. To see it live, the service, the static servers and the mirror are still running on this machine. Open http://localhost:5100, click **Run**, tap +, edit the title, press **Ctrl+S**.
5. Clean up when done:
   - `docker rm -f r0-dart-services`
   - stop the `node` processes running `serve.mjs` and `storage-mirror.mjs`
   - optionally delete `spikes/r0-compile/.cache` (239 MB, gitignored) and `D:\Projects\_vendor\dart-pad`
6. Rotate the Supabase service key (Dashboard → Project Settings → API).
