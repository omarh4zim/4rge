# Phase 2: Design System & App Shell

**Goal:** Establish the core visual language, global layouts, and authentication UI before adding logic.

## Task List

| ID      | Task                                | Owner             | Dependencies | Status                                                                                           | DoD |
| ------- | ----------------------------------- | ----------------- | ------------ | ------------------------------------------------------------------------------------------------ | --- |
| **2.1** | ✅ Setup 21st.dev Magic & Shadcn UI | frontend-engineer | None         | Shadcn components added. High-quality navbar and auth blocks sourced from 21st.dev.              |
| **2.2** | ✅ Build App Shell & Navigation     | frontend-engineer | 2.1          | Navbar implemented with XP, streak, avatar, and breadcrumbs. Responsive container ready.         |
| **2.3** | ✅ Build Workspace Layout           | frontend-engineer | 2.2          | 3-pane resizable layout implemented (Instruction, Code, Preview). Uses `react-resizable-panels`. |
| **2.4** | ✅ Authentication UI                | frontend-engineer | 2.1          | Sign In / Sign Up cards created. Supabase Auth hooked up for UI state (even if mocked/local).    |
| **2.5** | ✅ Component Sandbox (`/dev/ui`)    | frontend-engineer | 2.1          | Storybook/Dev route created to visually review all components in isolation.                      |
| **2.6** | ✅ Visual Quality & DevTools QA     | devops            | 2.5          | Chrome DevTools MCP runs visual checks on `localhost:3000`. No console errors, no overflows.     |

## Notes & Open Decisions

- Relying on tailwindcss `v4` styling constraints.
- Auth cards should follow `05-ux-ui-spec.md` (dark mode first, Flutter blue accents).
- 3-pane layout must be smooth and performant without flickering.
