# Phase 6: Course Curriculum, Quest Graph & Progression Engine

## Goals

- Build the production dynamic route for quests (`app/quest/[slug]/page.tsx`), replacing the sandbox mock.
- Fetch active quest details (instructions, starter code, test assertions, XP bounty) from Supabase.
- Wire the Submit flow to write to `public.quest_progress`, `public.submissions`, and `public.xp_events`.
- Build the Curriculum Path / Quest Tree View (`app/courses/page.tsx`).
- Implement progression gating (quest nodes remain locked until prerequisite quest is completed).
- Seed the first course module ("Flutter Foundations": Quests 1 through 5) via a SQL migration.

## Task Checklist

- [x] T1: Seed first course module with a SQL migration (`supabase/migrations/20240101000001_phase6_seed_curriculum.sql`). (Owner: curriculum-author, backend-db)
- [x] T2: Create `app/quest/[slug]/page.tsx` and fetch quest data from DB. (Owner: frontend-engineer)
- [x] T3: Update the `WorkspaceLayout` component to accept dynamic quest data and wire up the Submit flow to the actual APIs/DB logic. (Owner: frontend-engineer)
- [x] T4: Create the Curriculum Path / Quest Tree View at `app/courses/page.tsx`. (Owner: frontend-engineer)
- [x] T5: Implement progression gating and UI logic for locked vs completed quests. (Owner: frontend-engineer)

## Acceptance Criteria (DoD)

- The `/courses` route displays a visual map of the quests.
- Quests are locked unless their prerequisites are completed (except the first one).
- Clicking an unlocked quest goes to `/quest/[slug]`.
- The `/quest/[slug]` route loads instructions, starter code, and assertions dynamically from the DB.
- Passing a quest writes successfully to the DB and updates XP.
- Seed data contains 5 well-defined quests for "Flutter Foundations" (Track B in curriculum).

## Risks & Open Questions

- How are assertions structured in the DB? A JSONB array is likely the best approach.
