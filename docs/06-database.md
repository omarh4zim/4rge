# 06 — Database (v3)

Migration: `supabase/migrations/20261008225311_v3_tutor.sql` (on top of the v2 chain). Tests: `supabase/tests/*.test.sql` (pgTAP, shared fixtures in `_fixtures.psql`).

## Tables

| Table              | What                                                                | Who reads                                      | Who writes                                  |
| ------------------ | ------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------- |
| `profiles`         | username, display name, avatar, `account_type` (student/teacher)    | own row                                        | own row (guard trigger)                     |
| `courses`          | a class: title, code label, term, join code, tutor limit, anonymize | owner + active students                        | teacher (owner); code by server             |
| `enrollments`      | student ↔ class, status active/left/removed                         | own + owner                                    | `join_course_by_code`; leave; owner removes |
| `lectures`         | one uploaded lecture; draft/published; import status                | owner; students when published                 | owner                                       |
| `lecture_slides`   | extracted text per slide (`number`)                                 | same as the lecture                            | owner                                       |
| `lecture_files`    | class code, exercise sheets, **solutions**                          | **owner only**                                 | owner                                       |
| `topics`           | split of a lecture: Understand content (jsonb), bridges, status     | owner; students when topic + lecture published | owner                                       |
| `examples`         | runnable code + walkthrough + predict prompt + slide-check result   | follows topic                                  | owner                                       |
| `exercises`        | practice item (predict/fix/fill/write/build/explain), starter code  | follows topic                                  | owner                                       |
| `exercise_secrets` | solution, hidden check code, expected output, hint ladder           | **nobody via the API** (service role only)     | server                                      |
| `attempts`         | one Check result                                                    | own + owner                                    | `record_attempt` only                       |
| `topic_progress`   | student's level per topic: learning / got_it                        | own + owner                                    | `open_topic`, `record_attempt`              |
| `tutor_messages`   | tutor chat log                                                      | own thread; owner via `tutor_questions`        | server (service role)                       |
| `flags`            | "this explanation is wrong/confusing"                               | own + owner                                    | student inserts; owner resolves             |
| `exams`            | exam-prep set: title, date, lectures, size                          | owner; students when published                 | owner                                       |
| `exam_attempts`    | one exam-prep run (totals computed by the server)                   | own + owner                                    | `record_exam_attempt` only                  |
| `pulse_reports`    | cached AI class-pulse summaries                                     | owner                                          | owner (server)                              |

`course_id` on lecture/topic children is denormalized for RLS and always overwritten by a trigger from the parent row.

## RPCs

| Function                                             | Notes                                                                                                                                   |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `preview_course_by_code(code)`                       | title, code label, teacher name; shares the 10 wrong codes/hour budget                                                                  |
| `join_course_by_code(code)` → (id, title)            | published + code enabled; removed students can't rejoin                                                                                 |
| `rotate_join_code(course_id)`                        | owner only                                                                                                                              |
| `class_roster(course_id)`                            | owner only; safe profile columns                                                                                                        |
| `open_topic(topic_id)`                               | marks learning (got_it if the topic has no exercises); owner previews leave no trace                                                    |
| `record_attempt(exercise_id, passed, code, summary)` | got_it when ≥ min(2, runnable exercises) passed, or, in an explain-only topic, every explain exercise answered; never downgrades; 600/h |
| `record_exam_attempt(exam_id, results)`              | totals computed server-side                                                                                                             |
| `tutor_questions(course_id, since)`                  | owner only; usernames hidden when `anonymize_questions`                                                                                 |
| `check_rate_limit(key, max, window)`                 | service role only (auth, tutor, compile limits)                                                                                         |

## Storage

`course-materials` (private): `courses/<course_id>/lectures/<lecture_id>/<file>`, owner only. `avatars` (public): `<user_id>/<file>`.

## Removed in v3

quests, quest_secrets, course_modules, course_items, quiz_secrets, item_progress, submissions, xp_events, user_achievements, course_announcements, live_sessions, live_snapshots, snippets, notifications, compile_cache, the public catalog (`visibility`), slugs, XP/streak/public-profile columns, the `self_learner` account type.
