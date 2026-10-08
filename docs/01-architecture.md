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
4. The browser gets compiled JS + a random nonce. The harness runs the student's `main` in a zone that captures `print`, waits for frames (Flutter), runs each check (5 s timeout) and prints `\u0001FOURGE:<nonce>:{json}` lines that the runner consumes (`lib/code/check-result.ts`).
5. The UI calls `record_attempt` (server action `app/actions/practice.ts`).

Check API (`FourgeT`): `check(name, body)`, `expectEq/True/False/Close/Contains/Throws`, `output`, `lines`, `expectOutput/OutputContains/Line`; Flutter: `pump`, `find<T>`, `count<T>`, `expectWidget<T>`, `texts`, `hasText`, `expectText`, `expectNoText`, `enterText(indexOrHint, text)`, `tap(label)`, `tapType<T>()`.

A student can fake a pass from their own browser; it only changes their own practice record (spec §7).

## AI (Gemini)

See §AI in `docs/01-architecture.md` once V4 lands: `lib/ai/*` (server only), model from `GEMINI_MODEL`, `AI_FAKE=1` for tests.
