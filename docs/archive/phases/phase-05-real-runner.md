# Phase 05 — Real Execution Engine Spike ✋

**Role**: `runner-engineer`

## Goals

Replace the superseded regex-based AST engine with a **real** Execution Engine. Every "pass" must guarantee the code actually ran and successfully produced the requested behavior/output. We are implementing two parallel execution tracks.

### Track A: Dart Test Runner (Logic Quests)

- **Concept**: A real execution environment using Fly.io Machines (microVMs) running a Dart-only image.
- **Workflow**:
  1. A student submits code for a logic quest.
  2. The Vercel `/api/quests/[id]/submit` endpoint provisions a fresh Fly Machine.
  3. The machine writes the student's code alongside a hidden `tests.dart` file.
  4. Executes `dart test --reporter json` natively.
  5. The machine is destroyed.
  6. The structured JSON test output is parsed to determine pass/fail and extract error hints.

### Track B: Compile Preview (UI Quests)

- **Concept**: Real Flutter rendering via a self-hosted `dart-services` compiler.
- **Workflow (Preview)**:
  1. Student types code in the Monaco editor.
  2. Code changes are debounced (~800ms) and sent to `/api/preview/compile`.
  3. The Vercel API proxies the request to our self-hosted `dart-services` which compiles the `main.dart` into JS.
  4. The compiled JS is cached by content hash.
  5. The client receives the JS and executes it securely within a sandboxed iframe (`sandbox="allow-scripts"`, no `allow-same-origin`).
- **Workflow (Submission & Assertion Grading)**:
  1. Student clicks "Submit Quest".
  2. Server compiles code via `dart-services`.
  3. Server performs a headless render of the compiled output (e.g., using a lightweight Playwright check).
  4. DOM assertions check for exact rendered elements (e.g. "AppBar title == 'Classroom Hub'") to ensure the app actually _rendered_ correctly, rendering regex-cheating impossible.

## Anti-Cheat / Testing Rule (The Process Rule)

A self-reported "PASSED" verdict is not a valid gate. **Every test runner submission must prove that non-functional, keyword-matching code fails assertions.** A submission that relies solely on pattern-matching keywords without functioning logic MUST fail grading.

## Implementation Plan

1. **Self-host / Sandbox Preparation**
   - Fork or deploy `dart-services` to establish the Track B compilation backend.
   - Configure a base Fly.io Dockerfile (Dart image) to accept dynamic code payload execution for Track A.
2. **Track A (Dart Test Runner) Implementation**
   - Build the server-side API bridge to provision, execute, read stdout (`json` reporter), and destroy Fly machines.
   - Map native Dart test failures to user-friendly "plain English" hints.
3. **Track B (Compile Preview & Headless Assertions) Implementation**
   - Implement the debounced `/api/preview/compile` route.
   - Build the isolated `<iframe sandbox="allow-scripts">` preview UI component to replace `FlutterLitePreview`.
   - Setup the server-side headless Playwright script to ingest the compiled JS and validate widget behavior DOM constraints.
4. **Cleanup & Migration**
   - Tear down and completely remove `lib/runner/test-runner.ts` (the regex AST engine) and `lib/flutterlite/*`.
   - Ensure the Vercel API seamlessly routes submissions between Track A and Track B based on quest definitions.

## Definition of Done (DoD)

- Malicious-sample suite is contained.
- A submission that only pattern-matches keywords with no working logic **fails**.
- Quests 1–3 (Track A + first Track B quest) grade correctly against real solutions AND real wrong answers.
- `lib/runner/test-runner.ts` and fake interpreters are deleted.
