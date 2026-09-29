# Phase 7: Performance Hardening, a11y & Production Polish

## Goals

- Verify production build (zero TSC errors, zero Next.js build failures, zero dynamic route generation warnings).
- Perform Accessibility (a11y) & SEO/Metadata Audit.
- Perform Strict Row Level Security (RLS) Audit on all Supabase tables.
- Implement Automated Vitest Suite for AST Test Runner and progression unlock logic.

## Checklist

- [x] Run `pnpm tsc --noEmit` and verify zero errors.
- [x] Run `pnpm build` and verify zero errors.
- [x] Add `aria-label` to all icon-only buttons (Run Code, Submit, panel toggles/resizers, phone bar actions).
- [x] Ensure proper heading hierarchies (`h1` through `h3`) across `/courses`, `/quest/[slug]`, and `/login`.
- [x] Configure dynamic OpenGraph/Twitter card metadata and document titles.
- [x] Verify RLS is strictly enabled on `profiles`, `quests`, `quest_progress`, `submissions`, `xp_events`.
- [x] Confirm authenticated users can only read/write their own records, and anonymous users cannot read private submissions or mutate progress.
- [x] Write and run unit tests for AST Test Runner (`lib/runner/test-runner.ts`).
- [x] Write and run unit tests for progression unlock logic.
- [x] Ensure `pnpm test` runs and passes cleanly.

## Definition of Done

- Production build passes with no errors or warnings.
- All accessibility and metadata audits are complete and fixes implemented.
- RLS is strictly enabled and verified for all tables.
- Vitest suite covers the AST runner and progression logic, and passes cleanly.
