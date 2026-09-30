# Phase 5: Quest Progression & Test Runner Engine

## Goals

- Build AST validation engine (`lib/runner/test-runner.ts`) to parse Dart code against structured quest assertions.
- Connect the "Submit" button to execute these assertions against the Monaco editor's current code.
- Provide inline feedback on failing tests with pedagogical hints.
- Write completion status to `public.quest_progress`, snapshot attempt in `public.submissions`.
- Calculate and award XP in `public.xp_events`, updating user profile total XP.
- Apply strict RLS policies on the above tables.
- Build a celebratory Quest Completion Modal / Dialog showing earned XP, animated badge, streak count, and "Next Quest" button.

## Task Checklist

- [x] T1: Create `lib/runner/test-runner.ts` and define AST parsing/assertion logic. (Owner: runner-engineer)
- [x] T2: Hook "Submit" button in `WorkspaceLayout.tsx` to run the test runner and show feedback. (Owner: runner-engineer)
- [x] T3: Setup Supabase database schema for `quest_progress`, `submissions`, `xp_events`, and RLS policies. (Owner: backend-db)
- [x] T4: Integrate API routes/actions to save passing submission, calculate XP, and update profile. (Owner: backend-db)
- [x] T5: Build gamified Quest Completion Modal UI component. (Owner: frontend-engineer)
- [x] T6: Integrate modal to show upon successful submission. (Owner: frontend-engineer)

## Acceptance Criteria (DoD)

- Tests correctly parse Dart code and validate UI structure (e.g., Widget hierarchy, Text values).
- Failing tests provide pedagogical hints.
- Passing a quest writes to DB (`quest_progress`, `submissions`, `xp_events`).
- XP calculation logic works properly (no double-awarding).
- RLS policies ensure data privacy and security.
- Completion modal displays correctly with XP, streak, and functional "Next Quest" button.
- E2E submission flow works from code editor to DB to Completion Modal.

## Risks & Open Questions

- What Dart parsing approach will be used in the browser? (Regex-based lightweight parser or an actual Dart AST parser in JS like `dart_style` ported, or simple string matching for phase 5?)
- Are we doing client-side AST parsing, or server-side? The prompt implies client-side AST or server-side. "Build the AST validation engine to parse Dart code against structured quest assertions". Let's use a lightweight AST-like parser for Dart in TS.
