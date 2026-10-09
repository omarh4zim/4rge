# 08 — Testing & QA (v3)

| Level   | Tool / file                                                                                                                                                    | What                                                                                                                                                                                                       |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit    | Vitest (`__tests__/`)                                                                                                                                          | gates, passwords, usernames, code API handler, composer, AI schemas/prompts/fake, check-error mapping                                                                                                      |
| Live    | `DARTPAD_LIVE=1 pnpm exec vitest run __tests__/dartpad.live.test.ts`                                                                                           | composed programs (student + harness + checks + stdin shim) compile on the real DartPad backend                                                                                                            |
| DB      | pgTAP (`supabase test db`)                                                                                                                                     | RLS for classes, content visibility, secrets, attempts, tutor log, flags, exams, pulse, storage, insert-returning                                                                                          |
| E2E     | Playwright (`e2e/`, own server on :3100, local Supabase, real DartPad backend, `AI_FAKE=1`)                                                                    | the flows below, with screenshots in `docs/verification/V<n>/`                                                                                                                                             |
| Real AI | `REAL_AI=1 REAL_LECTURE="assets/<lecture>.pdf" [REAL_LECTURE_FILES="assets/<code>.txt,…"] PW_CHANNEL=chrome pnpm exec playwright test e2e/import-real.spec.ts` | one real lecture through the real Gemini model: import, every exercise verified by running its solution, two tutor questions. Output goes to the git-ignored `.real-import/` (it's the teacher's material) |

## Critical E2E flows

1. `runner.spec.ts`: console input via the Input box; a Dart Check fails with the missing names, the solution passes; a keyword-stuffed fake fails; a Flutter Check types into fields and taps a button.
2. `student.spec.ts`: join by code → topic map → topic room (slide text, quick check, walkthrough, predict, run with input) → practice (hint ladder, failing then passing Check, predict) → level goes to got it → tutor stream and quota → exam prep → 360 px layouts.
3. `teacher.spec.ts`: create a class → import a lecture PDF (+ class code) → review → verify an exercise by running its solution → publish → a student joins and sees it → students grid + CSV → pulse → exam set → settings; a student is redirected from `/teach`, another teacher gets 404 on pages and the CSV API.
4. `auth-*.spec.ts`, `settings-account.spec.ts`, `security-headers.spec.ts`: sign-up, verify, login (email/username), generic errors, rate limits, account settings, headers.
5. `screens-v1.spec.ts`: landing (desktop, phone, reduced motion), auth and onboarding screens.

## Rules

- Never claim a flow works without a passing spec or a screenshot.
- `e2e/fixtures.ts` adds the per-worker client IP only to app requests; cross-origin requests must stay header-free (DartPad's CORS).
- The suite cleans up after itself (`e2e/global-teardown.ts`), so `supabase test db` can run right after.

## Human QA

Before real students: the teacher imports two or three real lectures with a Gemini key, reviews and publishes them; 3–5 students try it without help; log every stumble.
