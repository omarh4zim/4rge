# 01 — Architecture (v3)

```
Browser (app origin)                     Run frame (separate origin, sandbox="allow-scripts")
  Next.js pages + Monaco editor   ──postMessage(js)──▶  frame.js + require.js + flutter.js
        │  ▲                                              loads SDK JS from the DartPad backend,
        │  │ compiled JS                                  CanvasKit from www.gstatic.com
        ▼  │
  Next.js server (Vercel)
    /api/code/*  ──▶ DartPad backend (Google's public stable.api.dartpad.dev)
    /api/tutor   ──▶ Gemini API (server key)
    server actions ──▶ Supabase (RLS)   · admin client only for secrets/tutor log/rate limits
```

## Runner

- **Compiler:** `lib/code/compile-client.ts` calls the DartPad backend's v3 API (`compileNewDDC`, `compileNewDDCReload`, `analyze`, `format`, `complete`, `document`). Default base: `https://stable.api.dartpad.dev`; `COMPILE_SERVICE_URL` can point at a self-hosted `dart_services` later. `/api/code/*` (`lib/code/handler.ts`) requires an onboarded session and applies per-user limits, which also keep us a polite client of Google's instance.
- **Trade-off (replaces ADR-003):** no SLA, versions move when Google upgrades; in exchange hosting is $0. If it breaks, the base URL is one setting.
- **Run frame** (`run-frame/`, its own static deployment): loads `ddc_module_loader.js`, `dart_sdk_new.js`, `flutter_web_new.js` from the backend's `/artifacts/` and reads `/api/v3/version` at load time to take **CanvasKit for exactly that engine** from `www.gstatic.com`, so compiler, SDK files and engine can't drift apart. Messages only to/from the allowlisted parent origin.
- **Console input:** the Input box text is compiled in as a `stdin` shim (`lib/code/harness.ts#stdinShim`). Our top-level `stdin` shadows `dart:io`'s, so the teacher's `import 'dart:io'` examples run unchanged and echo input like a terminal.
- **Supported packages:** whatever the backend allows (`provider`, `go_router`, `http`, `shared_preferences`, `riverpod`, `intl`, …). Not available: Firebase, sqflite, path_provider, image_picker, flutter_test. Topics needing them are explained, not run.
- **Web vs VM output:** in the browser a whole-number double prints without `.0` (`25`, not `25.0`). Expected outputs and checks must come from running in the browser; the tutor explains the difference when a student compares with VS Code.

## Checks (practice only)

`POST /api/code/check {exerciseId, source}` (`lib/code/check.ts`):

1. RLS read of the exercise with the student's session (can they see it?), then the hidden `check_code` with the service role.
2. `lib/code/compose.ts` builds one library: harness imports on line 1 (so the student's line numbers don't move), the student's code with its top-level `main` renamed to `__fourgeStudentMain`, the harness, the check code, and the stdin shim. Composition only; nothing is validated by reading source.
3. The backend compiles it; compile errors located after the student's lines are rewritten into "the task also needs: `isLongTrip`".
4. The browser gets compiled JS + a random nonce. The harness runs the student's `main` in a zone that captures `print`, waits for frames (Flutter), runs each check (15 s timeout) and prints `\u0001FOURGE:<nonce>:{json}` lines that the runner consumes (`lib/code/check-result.ts`).
5. The UI calls `record_attempt` (server action `app/actions/practice.ts`).

Check API (`FourgeT`): `check(name, body)`, `expectEq/True/False/Close/Contains/Throws`, `output`, `lines`, `expectOutput/OutputContains/Line`; Flutter: `pump`, `find<T>`, `count<T>`, `expectWidget<T>`, `texts`, `hasText`, `expectText`, `expectNoText`, `enterText(indexOrHint, text)`, `tap(label)`, `tapType<T>()`.

A student can fake a pass from their own browser; it only changes their own practice record (spec §7).

## AI (Gemini)

- `lib/ai/gemini.ts`: REST `generateContent` (JSON with `responseJsonSchema`) and `streamGenerateContent?alt=sse` (tutor). Key `GEMINI_API_KEY`, two tiers: chat (tutor, error explanations, feedback, pulse) on `GEMINI_MODEL` (default `gemini-3.5-flash-lite`, picked in a side-by-side on the tutor prompt) and import (outline, topic drafts, code fixes) on `GEMINI_IMPORT_MODEL` (default `gemini-3.8-flash`). A 5xx or dropped connection is retried once, then the call moves to the next model: `GEMINI_FALLBACK_MODEL` (default `gemini-3.1-flash-lite`) for chat, the chat model for import; a 429 that asks for a short wait (≤ 35 s, the per-minute limits) is waited out once, otherwise it moves to the fallback. No temperature. Server only (`server-only`).
- `lib/ai/schemas.ts`: zod shapes for every AI answer; validated before anything is stored (one retry on invalid JSON).
- `lib/ai/prompts.ts`: outline, topic page, slide fix, tutor, error explanation, Explain-it feedback, class pulse. All input material is wrapped in tags and declared data. Rules baked in: taught-so-far, the teacher's style, browser output, never the full solution, the FourgeT check API.
- `lib/ai/fake.ts`: `AI_FAKE=1` gives deterministic answers (unit tests, e2e).
- **Lecture import** (`lib/teach/import.ts`, routes under `/api/teach/*`), one step per request: `extract` (unpdf: text per slide, plus attached PDFs) → `outline` (topics from the lecture's own Plan slide) → `generate` per topic (Understand sections, bridges, examples, exercises + secrets). Slide check: every example is analyzed by the DartPad backend; a failing one keeps `original_code`, gets an AI minimal fix if that compiles, and the teacher sees both. Exercises whose solution + checks don't compile are flagged in `topics.gen_error`; `verified` is set only after the solution passes its checks in a browser (teacher review).
- **Tutor** (`/api/tutor`): onboarded student, burst limit + per-class daily quota (`courses.tutor_daily_limit`), context read with the student's own client (published material only), reference solution only inside a secret tag, thread history per topic/exercise, both sides logged to `tutor_messages`. The question is saved (and counted) only after the first piece of the answer arrives: if Gemini is busy or out of free quota the student gets a JSON error, keeps the question in the box and loses no question. A used-up free daily allowance is its own error (`AiError` kind `daily`, API code `ai_daily`); the UI shows when it returns in the student's local time (`lib/ai/reset.ts`, midnight Pacific). After 8 s without an answer the panel says the tutor is busy instead of showing bare dots.
- `/api/ai/explain` (errors/failed checks in plain English) and `/api/ai/feedback` (Explain-it, records an attempt).

## Lecture packs (prepared lectures, no AI)

A lecture pack is one lecture as JSON (`lib/teach/pack.ts`, format `4rge-lecture-pack@1`): slide text, class files and finished topic drafts in exactly the shape the AI generator returns (`TopicDraftSchema`). The teacher imports it on the Lectures page ("Import a lecture pack", `POST /api/teach/classes/[classId]/packs`, owner-only). It goes through the same `saveTopicDraft` as AI drafts: examples are compile-checked on the DartPad backend (no AI fix), exercises and their secrets are stored the same way, and the lecture lands as a draft to review, verify and publish.

Authoring: `node scripts/build-packs.mjs <srcDir> <outDir>` turns folders of `lecture.json` + real `.dart` files (a string like `@code/x.dart`, a path ending in .dart, .txt or .md, is replaced by that file; `pdf` fills the slide text and attached PDFs become text) into packs. Packs made from a teacher's material live with that material (the git-ignored `/assets`), never in the repo; the committed demo pack in `e2e/fixtures/packs` is made-up content for tests.

Hidden runners (teacher verify, console programs) keep their frame inside the viewport, transparent and `inert`. Chrome throttles cross-origin iframes that are off screen or invisible, so a Flutter check there timed out: while a Flutter check runs, `useHiddenRunner` shows the frame in a small corner panel ("Running the reference solution against its checks…").
