# 00 — Vision

## One-liner

**4RGE** is Boot.dev for Dart & Flutter, with a classroom layer on top: anyone can learn from 4RGE's own public courses, and any teacher can run a private course for their class, with live coding, real compiled Flutter in the browser, and automatic grading. Zero setup.

## The problem it solves (validated, not hypothetical)

In CSC 311 (Mobile Application Programming), lab PCs and student laptops can't run Android Studio or the emulator. The professor already falls back to VS Code + Flutter-in-Chrome to live-code during lectures, and students can't follow along on their own machines. 4RGE removes the setup entirely: open a URL, write Dart/Flutter, see a real phone preview, get graded.

## Who uses it

| Account type                              | Who                      | What they get                                                                                                                   |
| ----------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| **Student**                               | Enrolled in a real class | Joins their teacher's private course with a code, plus any public course                                                        |
| **Self-learner** (personal)               | Learning on their own    | Public 4RGE courses, sandbox, leaderboard                                                                                       |
| **Teacher**                               | Runs a class             | Everything a learner gets, plus the **Teach** area: create private courses, build content, go live, see progress, export grades |
| **Admin** (internal, never self-selected) | 4RGE staff (you)         | Publishes the public 4RGE courses                                                                                               |

Student and self-learner have identical permissions; the choice only changes onboarding copy and dashboard prompts.

## Course model (resolved; supersedes the earlier "no catalog, one enrollment" model)

- **Public courses** are made by 4RGE (admin), listed in the catalog, and anyone can enroll in one click.
- **Private courses** are made by teachers, **never listed anywhere**, and reachable only with their join code. Entering a valid code enrolls the student; the teacher sees them on the roster immediately.
- A user can be enrolled in **many** courses at once. The dashboard shows all of them.
- Nothing in the app hardcodes a course. CSC 311 is just one private course row owned by a teacher account.

### Why letting people pick "Teacher" at signup is safe

Every teacher power is scoped to **courses that teacher owns**. A student who picks "Teacher" to snoop gets an empty Teach area: they can see only students who chose to join _their_ course with _their_ code. There is no global roster, no cross-course access, and no way to publish a public course (admin only). So the self-selected role grants no access to anyone else's data. A "Verified educator" badge (checked by institution email or by you) is a later nice-to-have, not a security control.

## Product pillars

1. **Learn** — Boot.dev-style path: lessons → practice → graded quests → XP, streaks, levels.
2. **Play** — Sandbox: a real Flutter compiler in the browser with hot reload, save and share snippets.
3. **Teach** — Course builder, Live Class (students watch the teacher's code and phone in real time and can fork it), gradebook, insights.

## Principles

1. **Zero setup.** Open URL → code → see phone.
2. **Real, never faked.** Every preview is real compiler output; every "pass" is a real test run. No regex grading, ever.
3. **Small wins.** Quests take 3–10 minutes and teach one idea.
4. **Guided, never stuck.** 3-level hints, plain-English error explanations.
5. **Teachers save time, never spend it.** Any teacher feature must remove work (grading, setup, live demos), not add a new admin chore.
6. **Fun without dark patterns.** XP and streaks reward progress; no guilt copy, no fake urgency.

## Core loops

- **Learner:** dashboard → continue course → lesson → practice in sandbox → submit quest → XP → next.
- **Teacher:** create course → share code → build/import content → go live in lecture → check insights → export grades.

## Success metrics

- Activation: ≥60% of new learners pass their first quest in the first session.
- Teacher activation: a new teacher creates a course and gets ≥1 student joined within 24h.
- D7 learner retention ≥25%.
- Sandbox: Run → phone updated p95 < 4s; hot reload < 1.5s.
- Live Class: teacher edit → student screen p95 < 1s.

## Non-goals (v1)

Drag-and-drop visual builder (4RGE is code-first), native device features, app-store publishing, payments, a native mobile app, public course marketplace for teachers (only admin publishes public courses).
