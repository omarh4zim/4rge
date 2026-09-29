# 08 — Testing & QA

| Level     | Tool                                           | What                                                                                                                                                                        |
| --------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit      | Vitest                                         | XP math, streak logic (TZ/DST), username rules, identifier resolution, join-code normalization, error-translation table, content loader                                     |
| Component | Vitest + Testing Library, Storybook            | UI states (loading/empty/error)                                                                                                                                             |
| DB        | pgTAP (`supabase test db`)                     | RLS per 06 (private course unlistable, secrets unreadable, teacher A vs teacher B, admin-only public), RPCs (`join_course_by_code`, `enroll_public`, idempotent `award_xp`) |
| E2E       | Playwright                                     | Critical flows below, fresh browser contexts, screenshots saved per phase                                                                                                   |
| Runner    | runner test suite + malicious samples          | correct pass/fail, keyword-stuffed code fails, containment, validation gate                                                                                                 |
| Content   | `pnpm content:validate` (uses the real runner) | solution passes; **starter fails**; hints present                                                                                                                           |
| Sandbox   | Playwright                                     | Counter runs; hot reload keeps state; syntax error shows squiggle + console message; Dart-only console mode                                                                 |
| A11y      | axe-core in CI                                 | zero critical/serious                                                                                                                                                       |
| Perf      | Lighthouse CI, k6                              | budgets in 05; 200 concurrent submissions                                                                                                                                   |

## CI gates (must pass to merge)

lint · typecheck · unit · pgTAP · content:validate · build · Playwright critical flows · malicious-sample suite · axe · secret scan.

## Critical E2E flows

1. Email signup → 6-digit code → onboarding (Student + class code) → dashboard shows the course.
2. OAuth-style signup (mocked provider in test env) cannot reach `/dashboard` without finishing onboarding.
3. Login by username and by email; identical error for bad username vs bad password; forgot/reset password.
4. Self-learner enrolls in the public course from the catalog and completes a lesson + practice item.
5. Student submits a failing then a passing quest; XP awarded once.
6. Teacher creates a course, adds a module with lesson/PDF/practice/quest, validation gate blocks a bad quest, publishes, shares code; student joins in a second context and appears on the roster.
7. Student opening `/teach` or another teacher's course URL is refused (redirect / 404).
8. Live Class: teacher edits; viewer updates within ~1 s; viewer forks without affecting host.
9. Sandbox: save, share, open share link logged out, click-to-run.

## Human QA

After each phase, the human clicks through the "How to check it yourself" list in the phase report. Before the pilot: 3–5 real students and the professor try it without help; log every stumble.
