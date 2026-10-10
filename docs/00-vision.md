# 4RGE — Product Spec v3 (LOCKED)

> Source of truth. If the code disagrees with this file, the code is wrong.
> Anything not listed here is out of scope. Changing this file needs the human's OK.
> Supersedes the v2 spec in `archive/v2/00-vision.md` (decided 2026-10-09).

## 1. What 4RGE is

A free web tool that turns one teacher's own Flutter/Dart course into a **personal tutor and practice space** for every student in the class, especially the ones who are behind.

- **Practice and tutoring only.** 4RGE never gives grades. The course grade lives in the teacher's own system (for CSC 311 it is 95% exams), so 4RGE's job is to get students to understand the material and pass the teacher's exams.
- **Not a race.** No locked steps, no timers, no leaderboard, no XP. Students see their own progress only. The app suggests what to do next and never forces it.
- **100% the teacher's material.** Every explanation, example, exercise and tutor answer comes from the class's uploaded slides and class code, and cites them ("Lecture 5 · slide 12").
- Subject: Flutter / Dart only. English only. Classes are private and joined by code. No catalog.

## 2. Roles

| Role    | How they get it                             | What they can do                                                          |
| ------- | ------------------------------------------- | ------------------------------------------------------------------------- |
| Teacher | Picks "I'm a teacher" at signup. No checks. | Create classes, upload lectures, review/edit/publish AI drafts, see pulse |
| Student | Default at signup.                          | Join classes by code, learn topics, practise, use the tutor, exam prep    |

- A teacher account can be run by the teacher or by a helper (TA) on the teacher's behalf.
- Students can never reach `/teach` or any teacher API (RLS **and** route gates).
- A student only sees **published** content of classes they joined.

## 3. Content model

```
Class        "CSC 311 – Mobile Application Programming, Fall 2026"  (join code)
└── Lecture  "Lecture 6 – Creating Interactive Applications"  (one uploaded PDF + optional class code files)
    └── Topic  "setState()"  (split from the lecture's own Plan/Outline slide)
        ├── Understand   plain-language explanation, every paragraph cites slides, quick check questions
        ├── Examples     the teacher's own code, runnable, with a line-by-line walkthrough
        └── Practice     a ladder of exercises (types below), each with a real-execution Check
```

Practice types (all checked by **running the code for real**, never regex):

| Type             | Student does                                       | Check                                                    |
| ---------------- | -------------------------------------------------- | -------------------------------------------------------- |
| Predict          | Reads code, writes what it prints                  | We run it and compare with what they wrote               |
| Fix the bug      | Repairs code that fails to compile or misbehaves   | Compiles + hidden checks pass                            |
| Fill the gap     | Completes the teacher's example with parts removed | Hidden checks pass                                       |
| Write it         | Solves a task in the teacher's style               | Hidden checks call their functions                       |
| Build the screen | Builds a Flutter screen                            | Checks drive the running app: type, tap, read the screen |
| Explain it       | Explains code in their own words                   | AI feedback only, no pass/fail                           |

Rules for generated content:

- **Taught-so-far:** content and tutor answers only use concepts from published lectures up to the current one ("use only widgets covered in class").
- **Bridges:** a topic links back to the earlier lecture it builds on ("onChanged is a callback — Lecture 3").
- **Slide check:** every code example from slides or class files is compiled on upload; failures are shown to the teacher with a suggested fix before students see them.
- Teacher solutions and check code never reach the browser as source; the tutor may use them to give hints, never to give the answer.

## 4. Student experience

Sign up → username (blocking) → class code → class home.

- **Class home (topic map):** lectures in order, topics inside, each with the student's own level (New · Learning · Got it). "Continue" button, "new this week" marker.
- **Topic room:** one topic as short steps, one idea each (reports/Step by step coding lesson UX.md): a start step (what it's about, up to 4 "words you'll see", how long it takes), then each section followed by the quick checks that test it (answer first, then the why) and the examples that illustrate it, then practice. "Step 3 of 11", a step list, Back and "Next: <step>", one URL per step, nothing locked; "Read all" shows the whole topic on one page for revision. The tutor panel follows the step and is offered at mistakes ("Explain it another way", "Explain these lines", after two missed questions).
  - "Walk me through it" steps through example code line by line.
  - Predict-then-run prompts before running examples.
  - Console input: an Input box feeds `stdin.readLineSync()` so console examples run in the browser.
  - Failed Check → error explained in plain English + hint ladder (nudge → point to the slide → show the shape). Never the full solution.
- **Exam prep:** the teacher sets an exam (title, date, which lectures). Students take a mixed exam-style set with no hints until the end, then get weak spots linked back to topics. Doubles as a before/after quiz.
- Code runs in the browser (real Dart/Flutter compiler, see §7).

## 5. AI tutor

- Panel on every topic and exercise. Knows the topic, the class's slides, the code on screen and the last error.
- Grounded only in the class's material; taught-so-far rule applies.
- Hints and explanations; **never** the full solution of a practice exercise.
- English. Daily limit per student (configurable, default 30 questions).
- Questions are logged so the teacher can see what confused students (anonymized by default).
- Provider: Gemini API, free tier (the owner can't pay for a key). Google may use prompts to improve its products, so the privacy page and the tutor say so and ask students not to share personal details. Key is server-side only. One key per place (live app, local testing), switched by hand; never rotate keys or accounts to get around Google's limits (Google APIs Terms, "API Limitations").

## 6. Teacher experience

- **Classes:** create a class, share the join code.
- **Lecture import:** upload a lecture PDF (+ optional class code files). 4RGE extracts the slides, proposes topics from the lecture's own outline, compiles every code example (slide check), and drafts Understand / Examples / Practice per topic. The teacher reviews, edits inline, and publishes. Unpublished content is invisible to students.
- **Lecture packs (no AI):** a lecture can also arrive already written, as a JSON pack in the same shape the AI produces (topics, examples, exercises with solutions and checks). It goes through the same compile check and lands as a draft for the same review, verify and publish. The CSC 311 lectures so far were prepared this way, so the API key is only needed for the tutor and the other student-facing help.
- **Class pulse:** top confusions (tutor questions + failed checks, grouped), hardest exercises, students who are falling behind, and a suggested 10-minute recap for the next lecture.
- **Students:** grid of students × topics coloured by level; CSV export of progress (not grades).
- **Exams:** create exam-prep sets (title, date, lectures covered).
- **Flags:** students can flag a confusing/wrong explanation; flags land in the teacher's inbox.

## 7. Tech and cost

- Next.js on Vercel (Hobby), Supabase Free (auth, DB, storage, RLS). Hosting cost: **$0**.
- Auth: email + Google OAuth only.
- Code execution: our editor + run frame (separate origin) using Google's public DartPad backend (`stable.api.dartpad.dev`) for compile/analyze/format. No compile server of our own. Supported packages are whatever DartPad supports (no Firebase, sqflite, path_provider, flutter_test).
- Checks run in the browser: the server appends hidden check code to the student's code, compiles it via DartPad, and the run frame reports results. Good enough for practice (it can be faked by a determined student, which only hurts them).
- AI: Gemini API (free tier; a paid key works the same way) for the tutor, error explanation, Explain-it feedback and pulse (fast, cheap model), and for importing new lectures (stronger model) when no pack is used. The whole course text is small enough to send as context; no vector search.

## 8. Out of scope (delete if present)

Public catalog · public profiles · sandbox/snippets/sharing · grading runner and grades · assignments/deadlines · XP, levels, streaks, achievements, leaderboards · Live Class · announcements/notifications · Arabic/RTL · GitHub OAuth · teacher verification · self-learner accounts · regex/AST "grading" or FlutterLite-style engines · anything not listed here.
