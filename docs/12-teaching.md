# 12 — Teaching (Teach area, course builder, Live Class)

## The honest test for every teacher feature

If a teacher uploads a PDF and students download it, 4RGE is a worse Google Classroom: students already have the slides. A teacher feature is worth building only if it **turns the teacher's material into something students do**, or **removes a chore the teacher already has** (setup, live demos, grading). Everything below passes that test, and is ordered by value.

| #   | Feature                              | Helps students by…                                                                                     | Saves the teacher…                                           |
| --- | ------------------------------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| 1   | **Live Class**                       | Watching the professor's code and phone preview live on their own screen, and forking it to experiment | The VS Code + projector + "everyone install Flutter" routine |
| 2   | **Practice items**                   | Opening a runnable exercise (starter code) in one click, with the solution unlocked after an attempt   | Emailing zip files and debugging student setups              |
| 3   | **Materials with runnable examples** | Every code block found in the lecture PDF gets a **Run** button that opens it in the sandbox           | Nothing extra; it's automatic after upload                   |
| 4   | **Teacher-authored graded quests**   | Instant feedback with specific failing checks instead of waiting a week for grades                     | Manual grading, since the gradebook fills itself             |
| 5   | **Insights**                         | Getting help sooner, because the teacher sees who's stuck                                              | Guessing what the class didn't understand                    |
| 6   | **AI draft assistant**               | More practice material, reviewed by the teacher                                                        | Writing exercises and quizzes from scratch                   |

## Routes

| Route                              | What                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| `/teach`                           | My courses (cards: students, completion %, live button) + **New course**                         |
| `/teach/new`                       | Create-course wizard                                                                             |
| `/teach/[courseId]`                | Course workspace, tabs: **Content · Students · Insights · Gradebook · Announcements · Settings** |
| `/teach/[courseId]/items/[itemId]` | Item editor                                                                                      |
| `/live/[sessionId]`                | Host view for the owner; viewer view for enrolled students                                       |

## Create course (`/teach/new`)

One screen: course code label (e.g. "CSC 311"), title ("Mobile Application Programming"), term, short description, cover color. Creates a **private draft** with an 8-character join code (alphabet without 0/O/1/I/L). Next screen: "Start with an empty course" or "Start from a 4RGE template" (copies the public Foundations course's modules as a starting point the teacher can edit). Publishing is a separate explicit action; the join code only works once the course is published.

## Content tab (course builder)

- Left: modules (e.g. "Week 1 · Getting Started") with drag-to-reorder, optional release date per module.
- Right: items inside a module, drag-to-reorder, each with a kind badge, published toggle, due date, XP.
- **Add item** menu:
  - **Lesson** — markdown editor with live preview. Every ```dart code block renders with a **Run** button that opens it in the sandbox.
  - **Material** — upload a PDF (lecture slides). Rendered in an in-app viewer. After upload, the server extracts the text layer and detects code blocks; the teacher gets a checklist "Found 7 code examples — attach as runnable examples?" (teacher confirms; nothing is auto-published).
  - **Practice** — instructions + starter code edited in an embedded sandbox (the teacher runs it to check it compiles) + optional reference solution revealed to students after their first run or after the due date. Ungraded, small XP for opening and running.
  - **Quest** (graded) — see validation gate below.
  - **Quiz** — multiple-choice builder; answers stored server-side only.
- Students see the course as a path: modules as sections, items as nodes with done/next/locked states.

## Graded quest editor and the validation gate

Four panes: Instructions (markdown), Starter code, Reference solution, Tests. Track picker: **Dart** (logic, `package:test`) or **Flutter** (widget, `flutter_test`).

- Test templates to insert so teachers don't start from nothing: "function returns value", "prints expected output", "throws on invalid input", "widget with text exists", "tap button → text changes".
- Each test's `reason:` string is what the student sees when it fails; the editor requires one.
- **Publish is blocked until the gate passes**, run on the real runner:
  1. The reference solution passes **every** test.
  2. The starter code **fails at least one** test (otherwise the quest is free XP).
  3. Both finish inside the time and memory limits.
     The gate sets `quests.validated_at`. Editing starter, solution or tests clears it.

## Live Class (`/live/[sessionId]`)

This is the feature that replaces "VS Code + Chrome on the projector".

- Teacher clicks **Go live** on a course (optionally picking a practice item's starter code as the starting point). Enrolled students get a "Live now" banner on their dashboard and course page, plus a notification.
- **Host view:** the full sandbox (editor + phone with hot reload) plus a live bar: viewer count, **Pin checkpoint** (saves the current code with a label, e.g. "Row vs Column"), **End session**.
- **Viewer view:** read-only mirror of the teacher's editor and phone, updating in real time. **Fork** copies the current code into the student's own sandbox tab to experiment; **Back to live** returns. Checkpoints appear as a list they can open anytime.
- Transport: Supabase Realtime **broadcast** on channel `live:<sessionId>`. The host sends the full code (debounced ~300 ms) and cursor position; viewers compile it locally through the same compile service (cached by content hash, so 60 viewers compiling the same code hit the cache once). A snapshot is written to `live_snapshots` every 30 s and at every pin.
- After **End session**, a **Replay** item is added to the chosen module: a timeline scrubber over the snapshots plus the pinned checkpoints. Students who missed the lecture can step through it.

## Students tab

Join code (copy button, show as big text for the projector, rotate, enable/disable), roster (display name, username, joined date, progress %, last active), remove student.

## Insights tab

- Completion per module and per item (bar chart), who hasn't started, who's stuck (≥3 failed submissions on an item, or no activity for 7 days).
- **Common errors per quest**: submissions store a normalized `error_key` (e.g. `null_check_on_null`, `undefined_name`, `type_mismatch`), grouped as "14 students hit _Null check operator used on a null value_ on Quest 'Lists 2'". This tells the teacher what to re-explain next lecture.
- Everything scoped to the owner's course only.

## Gradebook tab

Rows = students, columns = graded items (pass/fail + attempts + completion date), totals. **Export CSV**.

## Announcements tab

Markdown post → shown on the course page and as a notification to enrolled students.

## AI draft assistant (last to build)

From a material PDF, generate **drafts** only: practice exercises, quiz questions, and quest skeletons. Drafts land unpublished in the builder, marked "AI draft". Quest drafts still must pass the validation gate. Nothing an AI writes reaches students without the teacher publishing it.

## Out of scope for now

Co-teachers/TAs, sections within a course, LMS (Moodle/Canvas) sync, plagiarism detection, proctoring.
