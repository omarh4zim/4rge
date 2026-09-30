# Phase 1: Scaffold & Agent Tooling

**Goal:** Clean repo, CI, conventions.

## Task List

| ID      | Task                         | Owner             | Dependencies | DoD                                                                                                 |
| ------- | ---------------------------- | ----------------- | ------------ | --------------------------------------------------------------------------------------------------- |
| **1.1** | ✅ Scaffold Next.js App      | frontend-engineer | None         | Next.js (App Router) initialized at root with TS, Tailwind, and ESLint. `package.json` uses `pnpm`. |
| **1.2** | ✅ Configure UI Libraries    | frontend-engineer | 1.1          | `shadcn/ui` initialized. Base tokens/colors added to `tailwind.config.ts` per `05-ux-ui-spec.md`.   |
| **1.3** | ✅ Setup Code Quality        | devops            | 1.1          | Prettier and Husky/lint-staged configured to format on commit.                                      |
| **1.4** | ✅ Setup Testing             | devops            | 1.1          | Vitest (unit tests) and Playwright (E2E) configured with empty test files.                          |
| **1.5** | ⏸️ GitHub Actions (Deferred) | devops            | 1.4          | _Deferred per user request._ CI workflows for lint, typecheck, unit, and build.                     |
| **1.6** | ✅ Repo Conventions          | frontend-engineer | None         | `.env.example`, `.github/PULL_REQUEST_TEMPLATE.md` with DoD checklist created.                      |

## Risks & Open Questions

- **Vercel / GitHub Integration:** The user has chosen to defer GitHub and Vercel setup for now. This means the official DoD for Phase 1 ("empty app deploys to Vercel preview; CI green") will be partially met (we will have a green local build, but no Vercel deployment yet).

## Execution Plan

I will start with Task 1.1 (Next.js initialization) since it's the smallest end-to-end slice and blocking everything else.
