# 03 — Curriculum (public course: "Dart & Flutter Foundations")

This is the **public 4RGE course** anyone can enroll in. It's authored in `/content` and synced by the admin script (10). Teachers' private courses (e.g. CSC 311) are built separately in the Teach area from their own lectures (12); a teacher can start from a copy of this course's modules. Track names: "Track A" = the `dart` track (console programs, `dart test`), "Track B" = the `flutter` track (widget apps, `flutter_test`).

Style: every quest = story hook (1–2 lines) → concept (≤150 words + code) → task → checks → hints. Each level ends with a **Boss Quest** (combines the level's ideas) and a 5-question quiz.

## Track A — Dart Foundations (Levels 1–5) — CLI/test quests

| L                                                                              | Theme                    | Quests                                                                                                                                                      |
| ------------------------------------------------------------------------------ | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1                                                                              | Hello Dart               | `main()`, print, comments; variables (`var/final/const`); types (int/double/String/bool); string interpolation; **Boss:** Student ID card printer           |
| 2                                                                              | Decisions                | operators, `if/else`, `switch`, ternary, null safety basics (`?`, `??`, `!`); **Boss:** Grade calculator (`isPassed`)                                       |
| 3                                                                              | Repetition & Collections | `for/while`, List, Set, Map, `map/where/reduce`, arrow functions; **Boss:** `getPassedGrades()`                                                             |
| 4                                                                              | Functions                | params (named/optional/default), return types, higher-order functions, closures; **Boss:** Discount engine                                                  |
| 5                                                                              | OOP                      | classes, constructors, private `_fields`, getters/setters w/ validation, inheritance, `abstract`, mixins; **Boss:** `DeliveryTrip` class with `totalCost()` |
| Also: exceptions (`try/catch/throw`), `async/await/Future` (Level 5.5, light). |

## Track B — Flutter Foundations (Levels 6–10) — phone preview quests

| L   | Theme        | Quests                                                                                                             |
| --- | ------------ | ------------------------------------------------------------------------------------------------------------------ |
| 6   | First screen | `runApp`, `MaterialApp`, `Scaffold`, `AppBar`, `Text`, everything-is-a-widget; **Boss:** "Classroom Hub" screen    |
| 7   | Layout       | `Column/Row`, `MainAxisAlignment`, `Expanded`, `Padding`, `SizedBox`, `Container`, `Stack`; **Boss:** Profile card |
| 8   | Styling      | `TextStyle`, colors, `ThemeData`, `Card`, icons, images; **Boss:** Theme a landing screen                          |
| 9   | Lists        | `ListView`, `ListView.builder`, `ListTile`, scrolling, data → widgets; **Boss:** Contacts list                     |
| 10  | Input        | `TextField`, `ElevatedButton`, forms, validation; **Boss:** Login form                                             |

## Track C — Making it Interactive (Levels 11–13)

11 `StatelessWidget` vs `StatefulWidget`, `setState` (Counter, toggle, Like button) · 12 Lifting state up, callbacks, passing data · 13 Lists that change (add/remove items) — **Boss:** Todo screen.

## Track D — Multi-Page Apps (Levels 14–16)

14 `Navigator.push/pop`, passing data between pages · 15 Named routes, `BottomNavigationBar`, `TabBar`, `Drawer` · 16 App structure: folders, splitting widgets into files, simple state management (`ValueNotifier` → intro to Provider concept). **Boss:** 3-screen app.

## Track E — Capstones (needs multi-file projects; see "Later" in REBUILD-PLAN)

1. Todo app · 2. Quiz app (score + results page) · 3. Recipe book (list → detail) · 4. Expense tracker (form + list + total) · 5. Free build with milestone checklist.
   Completing a capstone unlocks a shareable portfolio page + certificate (PDF).

## Beginner-help features (built into content)

- **Glossary tooltips** (`widget`, `state`, `null`, `class`…), **"What just happened?"** block after each Run, **error translator**, **3-level hints** (nudge → concept → near-solution), **worked examples** before each task, **spaced review** (a review quest resurfaces older concepts weekly).
- **Pre-Dart onboarding (Level 0, optional):** 5 mini-lessons "What is code / an app / a variable" for total beginners.

## v1 scope

Levels 0–10 (≈60 quests) for the pilot, written after R5 so every quest passes the real validation gate; Levels 11–16 next; capstones once multi-file projects exist.
