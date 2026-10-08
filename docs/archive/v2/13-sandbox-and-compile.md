# 13 — Sandbox, Compile Service & Grading Runner

## Why the current setup can't ship

Today the Next.js API runs `flutter build web` / `flutter test` on the developer's own machine. That works on localhost, but **Vercel functions have no Flutter SDK**, so on a real deploy every preview and every grade breaks. A full `flutter build web` also takes 10–40 s per run, which is fine for a submission and far too slow for a sandbox or a live lecture. Both problems have the same fix: move Dart/Flutter work into two small container services and let Vercel only host the web app.

## Topology

```
Browser ──► Vercel (Next.js app, auth, DB access)
   │           ├─► Compile Service  (self-hosted DartPad backend: analyze / format / complete / compile + hot reload)
   │           └─► Grading Runner   (dart test / flutter test on submissions, isolated per job)
   └─► Run frame (separate origin) ◄── compiled JS for the phone preview
Supabase: Postgres + Auth + Storage + Realtime (Live Class)
```

## 1. Compile Service (the real Flutter compiler behind the sandbox)

- **What:** self-host `dart_services`, the open-source backend that powers DartPad. It now lives in the DartPad monorepo at `github.com/dart-lang/dart-pad` → `pkgs/dart_services` (the old standalone `dart-lang/dart-services` repo is outdated; don't use it).
- **Why:** it is the real Dart/Flutter toolchain, and it already exposes what an in-browser IDE needs: analysis (errors/warnings for editor squiggles), formatting, completion, docs on hover, and DDC compilation **including hot reload** (`compileNewDDC` for a full run, `compileNewDDCReload` for an incremental reload that keeps app state). Endpoint paths are versioned (`/api/v3/...` on DartPad's hosted service); read the pinned source for the exact paths and payloads.
- **Pin an exact version.** dart-pad publishes no release tags, so the pin is a dart-pad commit SHA **plus** an exact Flutter stable version for the base image (never the moving `stable` branch). Current pin: dart-pad commit `8f0ff6e` + Flutter 3.47.5; see ADR-003. The compiler, the Dart SDK JS, and the Flutter web engine assets must all come from the same version, or the frame white-screens. Upgrades are deliberate PRs.
- **Hosting:** a container; the host is **deferred to R4** and budget-constrained (free or on-demand container hosting preferred; Fly.io vs Cloud Run left open in ADR-003). Whatever is picked must be warm during class, because start-up takes ~21 s. Flutter SDK images are large; size memory from the R0 spike (expect 2–4 GB). Optional Redis for compile caching.
- **Access:** only through Next.js API routes (`/api/code/analyze|format|complete|document|compile|reload`; `document` backs hover docs) that check the session, apply rate limits (compile 30/min/user, reload 120/min/user, analyze 120/min/user; format, complete and document 120/min/user each; plus one shared build budget of 60/min/user across compile + reload, since a reload recompiles the library), cap code at 100 KB, and cache compile results by SHA-256 of (code + compiler version) in `private.compile_cache` (bounded: ≤ 192 KB per entry, ≤ 500 entries, 24 h). One exception to the session check: a logged-out viewer of a shared `/s/[slug]` page may compile **that public snippet only**. The request carries the slug (and the `updated_at` the viewer saw; if the author changed the code since, the server answers 409 and nothing runs), the server loads the code itself, and the IP limit is 10/min. Anonymous callers can never send their own source. The DDC response is just the user's module (small), so proxying through Vercel is fine; the large SDK/engine files are static and served directly from the compile service or a CDN with long cache headers.

## 2. Run frame (where the compiled app actually runs)

- A tiny static page on a **separate origin** (e.g. `run.4rge.dev`, or a separate Vercel project) embedded as the phone screen: `<iframe sandbox="allow-scripts" src="https://run…">`. Student code must never run on the app's origin, where it could read the session cookie.
- **Loading cost and pre-warming (R4).** A frame has to load the DDC SDK and Flutter framework before it can run anything: about 90 MB of JS, roughly 4–5 s to parse on a laptop. To keep Run fast:
  - The frame preloads them before it says `ready`.
  - The sandbox and the item workspace create the first frame about a second after the page opens. This never runs code; it is skipped under Save-Data and not done on shared `/s/` pages or lessons.
  - On desktop-class devices (≥1024 px wide, ≥4 GB memory), one hidden spare frame loads after 15 s without a run or hot reload, ready for the next full Run.
  - Every full Run still gets a frame that has never run code.
  - Measured locally: first Run ≈1.1 s, Restart after idle ≈1 s, versus ≈5 s and ≈4 s without (`docs/verification/R4/latency-local.txt`).
- **Port DartPad's own frame bootstrap** (in `pkgs/dartpad_ui`) instead of hand-writing one: it loads the DDC module loader, the Dart SDK JS and the Flutter engine, receives compiled code via `postMessage`, runs it, applies hot reload deltas, and posts console output and errors back. Hand-rolled harnesses caused both earlier white-screen bugs. Keep the BSD license notice and add it to `docs/THIRD_PARTY.md`.
- Output is capped in the frame: `print` output is batched (~100 ms) and stops after 5,000 lines per run (2,000 characters per line), so a runaway loop can't flood the app.
- Parent ↔ frame messages (wire names from DartPad's protocol, ADR-003 §4): parent → frame `execute` (run), `executeReload` (reload); Restart has no message of its own, it is a full run in a fresh frame (a frame that has never run code); frame → parent `ready`, `started`, `reloaded`, `stdout`/`stderr` (console), `jserr` (error). Check origins on both sides:
  - **Frame side:** accept a message only if `event.source === window.parent` and `event.origin` is in the build-time allowlist (`RUN_FRAME_PARENT_ORIGINS`); post only to that origin, never `*`.
  - **Parent side:** because the frame is sandboxed without `allow-same-origin`, its origin is opaque and its messages arrive with `event.origin === "null"`. So the parent accepts a message only if `event.source === iframe.contentWindow` **and** `event.origin === "null"`. The `source` check is what ties it to our iframe.

## 3. Sandbox (`/sandbox`)

Layout: editor (left) · phone (right) · console (bottom, collapsible). Mobile: tabs Code · Phone · Console.

- **Run** (Ctrl/Cmd+Enter): full compile → phone boots.
- **Hot reload**: automatic on save (Ctrl/Cmd+S) while the app is running, via the reload endpoint; state is kept. **Restart** button for a clean start.
- **Editor intelligence**: squiggles from analyze (debounced 500 ms), autocomplete, hover docs, Format (Shift+Alt+F).
- **Console**: `print()` output and runtime errors, each error with a plain-English line from the error-translation table ("What this means / What to try"). The table lives in `lib/code/errors.ts`; R4 seeds it with the common compiler/runtime errors, and R5.3 extends it with `error_key` for grading.
- **Dart-only mode**: if the code doesn't import Flutter, run it as a console program: phone hidden, console output only (Track "dart" quests use the same mode).
- **Device picker** (small / regular / large phone, rotate) and zoom; the Android-style frame from 05.
- **Templates**: Counter, Todo list, Two-page navigation, Form with validation, Grid gallery, Dart console.
- **Snippets**: Save (to `snippets`), My snippets list, Fork, Share → `/s/[slug]` public read-only page with **Run** and **Fork**. Someone else's shared code never auto-runs; the viewer clicks Run.
- Unsaved work is kept in local draft storage so a refresh doesn't lose it.
- The same editor + frame component powers: the sandbox, Flutter quest previews, practice items, "Run" buttons in lessons and materials, and Live Class. One component, many entry points.

## 4. Grading Runner (submissions only)

- Separate container with the Dart + Flutter SDK and a small HTTP wrapper. The current headless `flutter test` logic moves here from the Next.js API.
- Request (signed with `RUNNER_SIGNING_SECRET`, from the Next.js submit route only): student code + test code pulled server-side from `quest_secrets`. Response: `{ passed, checks: [{name, passed, reason}], stdout, errorKey, durationMs }`.
- Dart track: `dart test --reporter json`. Flutter track: `flutter test --reporter json` (widget tests, no browser needed).
- Isolation per job and limits per 07-security (no network, time/memory/output caps, disallowed imports).
- The same runner powers the **validation gate** for teacher-authored quests (12-teaching).

## 5. What gets deleted

- Any `flutter build web` per preview run (keep it only for future full-project export).
- Any preview or grading path that runs inside the Next.js process.
- Anything still named FlutterLite, or any regex/string-matching "validation". A pass must always mean a real test run.

## Acceptance checks

- Counter template: Run → phone shows the app; edit the text, save → hot reload updates it **without** resetting the counter value.
- Syntax error → squiggle in the editor within ~1 s and a readable console message; no white screen.
- A shared `/s/[slug]` link opened in a logged-out browser shows the code and runs only after clicking Run.
- Deployed to Vercel + compile service: everything above works from a phone on mobile data, not just localhost.
- A keyword-stuffed submission with no working logic fails grading.
