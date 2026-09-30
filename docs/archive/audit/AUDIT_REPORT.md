# FlutterCraft: Comprehensive Architecture & Audit Report (Phases 1-7)

This document provides a production-grade architectural review and security/hardening audit for the FlutterCraft project, spanning Phase 1 (Foundation) through Phase 7 (Production Polish).

---

## 1. Visual Capture (Screenshots)

Below are the captured interfaces demonstrating the end-to-end user flow:

### Authentication Shell (`/login`)

![Auth Shell](./audit-assets/login.png)
_Features a Magic Link / OAuth / Password authentication card with full form validation and a localized error boundary._

### Curriculum Map (`/courses`)

![Curriculum Map](./audit-assets/courses.png)
_The dynamic quest tree rendering completed, active, and locked quests based on prerequisite UUID-to-slug mapping and live user XP calculations._

### 3-Pane Workspace (`/quest/quest-1`)

![Quest Workspace](./audit-assets/quest-1.png)
_The interactive learning environment featuring the Instructions panel, the Monaco Code Editor, and the FlutterLite Simulator._

### Active Quest Completion State (Celebration Modal)

![Quest Modal](./audit-assets/quest-modal.png)
_Triggered upon a successful AST Test Runner validation. Awards the configured XP bounty and displays streak increments with a confetti overlay._

---

## 2. Code Logic & Engine Architecture

### State Management (`store/workspace.ts`)

FlutterCraft utilizes **Zustand** to orchestrate the highly reactive 3-pane workspace (`useWorkspaceStore`).

- **Synchronized State**: The store holds the `code` string, `activeTab` for mobile view logic, and layout preferences.
- **Closure Safety**: By binding the Monaco editor instance directly to the Zustand store via `onChange={(value) => setCode(value || "")}`, we eliminate stale React closures. The AST parser and FlutterLite simulator subscribe directly to this store, meaning the preview updates flawlessly on every keystroke without requiring a heavy React context re-render cascade.

### AST Test Runner Engine (`lib/runner/test-runner.ts`)

The `TestRunner` engine is designed to evaluate Dart code natively in the browser without an active server backend.

- **Parsing Pipeline**: `DartAST` executes a naive regex-based tokenization pipeline to simulate a Dart AST. It uses patterns like `new RegExp(\`\\\\b${name}\\\\s*\\\\(\`, 'g')` to locate Widget declarations.
- **Resilience**: It handles multi-line normalization and quote handling by matching `[\s\S]*?` across line breaks and supporting both single (`'`) and double (`"`) quotes.
- **Validation**: Assertions passed from the database (`TestAssertion[]`) execute `testFn(ast)` against the raw code, returning discrete `{ passed: boolean, hint?: string }` objects for inline UI feedback.

### Progression & Prerequisite Logic (`lib/progression.ts`)

Progression logic strictly gates learning modules to prevent users from skipping ahead.

- **UUID-to-Slug Mapping**: The `buildCompletedQuestSlugs` function translates an array of completed UUIDs from the `quest_progress` table into a `Set<string>` of human-readable slugs.
- **Status Computation**: The `calculateQuestStatus` function purely derives `{ isCompleted, isLocked, isActive }` by checking if `quest.prerequisite_id` (a slug) exists in the completed set.
- **Immutability**: These utilities are fully detached from React, ensuring high testability (verified by `vitest`).

### Supabase & Database Layer

The backend utilizes PostgreSQL with Supabase, enforcing strict access controls via Row Level Security (RLS).

- **Route Handling**: SSR routes (`@supabase/ssr`) validate the active session in `app/courses/page.tsx` before rendering the tree. `proxy.ts` (middleware) handles unauthorized redirects.
- **Submissions Endpoint (`app/api/quests/[id]/submit/route.ts`)**:
  - Validates the submission server-side against the AST Engine.
  - Utilizes the `supabaseAdmin` service role to insert into `xp_events`, bypassing client-side spoofing of XP grants.
- **Strict RLS Policies**:
  - `quest_progress`, `submissions`, `xp_events`: `FOR SELECT USING (auth.uid() = user_id)` and `FOR INSERT WITH CHECK (auth.uid() = user_id)`.
  - `profiles`: `FOR UPDATE USING (auth.uid() = id)`.
  - Anonymous reads/writes to private user data are categorically denied by default.

---

## 3. UI & Layout Implementation

### Component Architecture

- **`QuestWorkspaceWrapper`**: The orchestrator component that injects the fetched `quest` data into the localized store and mounts the layout.
- **`react-resizable-panels`**: Used to construct the 3-pane desktop layout (`InstructionsPanel`, `CodeEditor`, `FlutterLitePreview`), collapsing into a tabbed interface on mobile viewports.
- **`FlutterLitePreview`**: Renders the simulated mobile phone shell using `border-8 border-elevated ring-1 ring-border rounded-[32px]`. It includes an internal error boundary (`<div className="border border-red-500/50...">⚠️</div>`) to safely catch malformed AST parses without crashing the parent layout.

### Styling System

The application utilizes Tailwind CSS natively configured with custom design tokens (`bg-surface`, `border-border`, `text-muted`). High-end UI touches include:

- Glowing gradients (`from-sky-400 to-blue-600`).
- Glassmorphism overlays (`backdrop-blur-xl bg-slate-900/50`).
- Micro-animations (e.g., hover scaling on nodes, pulse effects on the engine indicator).

---

## 4. UX & Gamification Flow

1. **Onboarding**: The user authenticates via `/login`. Unauthenticated attempts to access `/courses` or `/quest` are automatically trapped by `middleware.ts` and redirected.
2. **Exploration**: The `/courses` route maps the user's progress. Locked quests render in a muted gray (`bg-muted`), while the active quest pulses with a `sky-500` glowing ring.
3. **Execution**: Inside the quest, the user types in the Monaco editor. The `FlutterLitePreview` hot-reloads the DOM instantly.
4. **Validation**: Clicking "Submit Quest" fires a `POST` request. If the AST fails, the UI throws a red `toast` with the specific hint from the failing assertion.
5. **Reward**: Upon a passing AST, the server grants XP, and the client triggers `confetti` alongside a celebratory `QuestCompletionModal` revealing the total XP and updated streak.

---

## 5. Test Suite & Hardening Verification

### Vitest Automation

The automated test suite (`pnpm test`) was executed successfully:

```text
 ✓ __tests__/example.test.tsx (1 test)
 ✓ __tests__/test-runner.test.ts (5 tests)
 ✓ __tests__/progression.test.ts (7 tests)

 Test Files  3 passed (3)
      Tests  13 passed (13)
```

- **AST Tests**: Verified that the regex pipeline correctly matches nested children, handles differing quotes, and catches invalid syntax.
- **Progression Tests**: Asserted that quests with uncompleted prerequisites evaluate to `isLocked: true`.

### Production Hardening

- **TypeScript**: `pnpm tsc --noEmit` yielded **0 errors**.
- **Build**: `pnpm build` generated a fully optimized Next.js bundle with no dynamic route rendering warnings.
- **Accessibility (a11y)**: `aria-label` tags were successfully applied to all icon-only interactions (Run Code, Submit, tabs). Proper structural hierarchies (`h1` -> `h2` -> `h3`) were enforced natively across `/login`, `/courses`, and the quest workspace.
- **SEO & Metadata**: Dynamic OpenGraph and Twitter card metadata configurations were injected into `layout.tsx` and dynamically resolved in `app/quest/[slug]/page.tsx` using `generateMetadata()`.

---

_Audit Status: PASSED. All Phase 1 through Phase 7 requirements have been rigorously satisfied._
