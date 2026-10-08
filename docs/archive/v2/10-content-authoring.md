# 10 — Content Authoring

Two sources of course content, one quality bar:

- **Public 4RGE course** — authored as files in `/content` (format below) and synced into `courses/course_modules/course_items/quests/quest_secrets` by an admin-only script (`pnpm content:sync`). Solutions and tests go only into `quest_secrets`.
- **Teacher courses** — authored in the Teach area builder (12).
  Both pass the same **validation gate** on the real Grading Runner before a quest can be published.

## Folder per quest

```
content/courses/<track>/<NN-level>/<NN-quest>/
  meta.yaml      # id, title, kind, difficulty, xp, prerequisites, glossary terms, par_time_s
  quest.md       # briefing (story → concept → task → checks)
  starter.dart   # what the student sees
  solution.dart  # never shipped to client
  tests.dart     # server-side tests: package:test (dart track) or flutter_test widget tests (flutter track)
  hints.md       # ## Hint 1 / ## Hint 2 / ## Hint 3
```

## meta.yaml

```yaml
id: dart-05-03-delivery-trip
title: 'DeliveryTrip: a class with rules'
kind: quest # lesson | practice | quest | quiz
track: dart # dart | flutter
difficulty: medium
xp: 35
par_time_s: 420
requires: [dart-05-02-getters]
glossary: [class, getter, setter, encapsulation]
visible_checks: # shown to student (descriptions only)
  - "distance can't be negative"
  - 'totalCost() = distance × rate'
```

## quest.md skeleton

```md
# {title}

> {story hook, 1–2 lines}

## Idea

{≤150 words + tiny example}

## Your task

- [ ] step 1 …

## How you'll know you're done

{visible_checks rendered as checklist}
```

## Authoring rules

1. One new idea per quest. Reuse earlier ideas.
2. Starter compiles but fails ≥1 test; solution passes all.
3. Tests give **helpful failure messages** ("Expected 12.5 but got 0 — did you multiply by rate?").
4. Plain English; define each new term via glossary; no jargon walls.
5. Every quest has 3 hints (nudge → concept → near-solution).
6. Flutter quests are real Flutter: preview through the compile service, graded with `flutter_test` on the runner.
7. Run `pnpm content:validate` (real runner) before committing; the `verifier` subagent reviews content changes.

## AI-assisted drafting (allowed)

Draft with the `write-quest` skill, then a human checks the Dart/Flutter claims and tone.
