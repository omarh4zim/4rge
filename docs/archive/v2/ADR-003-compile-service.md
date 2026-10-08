# ADR 003: Compile service = self-hosted DartPad `dart_services`

**Status:** Accepted (R0, 2026-09-29). Built and deployed in R4. **Supersedes** ADR-001 (FlutterLite).
**Evidence:** `spikes/r0-compile/RESULTS.md`, screenshots `docs/verification/R0/01–06`.

## Context

- Today previews run `flutter create` + `flutter build web` inside the Next.js process (`lib/runner/flutter-compiler.ts:15,23`). That's tens of seconds per run, impossible on Vercel, and it serves student JS from the app's own origin (`docs/verification/R0/current-state.md` §3).
- Doc 13 asks for real compiler output, sub-second hot reload that keeps state, and student code isolated on another origin.

## Decision

### 1. What we run

DartPad's open-source backend, `pkgs/dart_services` from `github.com/dart-lang/dart-pad`, built from the upstream Dockerfile **unmodified**.

### 2. The pin

dart-pad publishes **no release tags** (checked 2026-09-29), so the pin has two parts, both required:

| Part            | Value                                                                              |
| --------------- | ---------------------------------------------------------------------------------- |
| dart-pad commit | `8f0ff6ee3599ab9b8e72a6fdca95e936b6ddbfa9` (main, 2026-09-28)                      |
| Flutter         | **3.47.5** stable (Dart 3.13.4, engine `af7e796e161ae0bb1ff0758c71a7105418bd9ded`) |

- Upstream's base image tracks the moving `stable` branch. Ours shallow-clones the exact tag and presents it as a `stable` checkout (dart_services only accepts `stable|beta|main`). See `spikes/r0-compile/flutter.Dockerfile`.
- The server reports the pin back from `GET /api/v3/version`. R4's health check asserts it.
- Image tag format: `4rge/dart-services:<dartpad-sha7>-<flutter-version>`.
- Upgrades are one deliberate PR that bumps both parts and re-runs the spike driver (`code-runner-change` skill).

### 3. Endpoints we use (all `POST /api/v3/...`, JSON)

| Endpoint              | Request               | Response              | Used for                                                                                             |
| --------------------- | --------------------- | --------------------- | ---------------------------------------------------------------------------------------------------- |
| `compileNewDDC`       | `{source}`            | `{result, deltaDill}` | Run / Restart                                                                                        |
| `compileNewDDCReload` | `{source, deltaDill}` | `{result, deltaDill}` | Hot reload. The server is stateless: the client keeps the last `deltaDill` (~8 KB) and sends it back |
| `analyze`             | `{source}`            | issues                | Editor squiggles                                                                                     |
| `format`              | `{source, offset}`    | formatted source      | Format                                                                                               |
| `complete`            | `{source, offset}`    | completions           | Autocomplete                                                                                         |
| `document`            | `{source, offset}`    | dartdoc               | Hover                                                                                                |

Also used:

- `GET /api/v3/version`
- `GET /artifacts/*`: `ddc_module_loader.js`, `dart_sdk_new.js`, `flutter_web_new.js`. These are static and public, cacheable forever per pin.

**Not exposed:** `/ws`, `compileDDC` (old DDC), `fixes`, and the Gemini endpoints `generateCode`, `updateCode`, `suggestFix`.

Compile errors come back as HTTP 400 with the compiler message, e.g. `main.dart:26:26: Error: Expected ';' after this.`

### 4. Frame bootstrap

A port of DartPad's `pkgs/dartpad_ui/web/frame.js` and the JS decoration from `frame.dart`, with one addition: the frame only accepts messages from, and only posts to, the app origin.

- The frame is `<iframe sandbox="allow-scripts">` on a separate origin. Without `allow-same-origin` its origin is opaque (`null`), which upstream's frame.js requires anyway.
- Messages:
  - parent → frame: `execute`, `executeReload` (the spike also had `restart`; R4 restarts by running in a fresh frame instead)
  - frame → parent: `ready`, `started`, `reloaded`, `stdout`, `stderr`, `jserr`
- BSD notice in `docs/THIRD_PARTY.md`.

### 5. Hosting: Cloud Run (decided at R4, 2026-10-04)

**Cloud Run**, request-based billing, **min instances 0** outside class so idle time costs nothing and light use fits the free tier. 2 vCPU / 4 GiB, concurrency 4 (compiles serialize inside the instance; analyze/complete are cheap), max instances 2, startup CPU boost, startup probe on `/api/v3/version`.

- Image path: GitHub Actions builds the pinned image and pushes it to **Artifact Registry** (Cloud Run can't pull from GHCR directly), then `gcloud run deploy` (`.github/workflows/compile-image.yml`).
- Cold start is ~21 s, so the instance is **warmed before class**: min instances raised to 1 for class hours, or a warm-up request a minute ahead; R8's "Go live" automates it (doc 09).
- Chosen over Fly.io (≈ $58/month always-on, no free tier), an Oracle Always Free VM (needs an arm64 image and self-run TLS/updates) and Hugging Face Spaces (sleeps, meant for ML demos). The numbers below were the inputs.

## Measured (spike, 8-CPU Docker Desktop host)

|                         |                                                                         |
| ----------------------- | ----------------------------------------------------------------------- |
| Warm full compile       | median **726 ms** (cold first compile 1.6 s)                            |
| Hot-reload compile      | median **655 ms**; ~1.0 s end-to-end including applying it in the frame |
| Analyze                 | median **46 ms** (the 500 ms debounce in doc 13 dominates)              |
| Container start → ready | **21 s** (analysis-server warm-up)                                      |
| Peak memory, one client | **1.6 GiB**                                                             |
| Image                   | 0.87 GB compressed / 3.75 GB on disk                                    |
| Compiled user module    | 34 KB, fine to proxy through Vercel functions                           |
| Concurrency             | `serialize()` runs **one compile at a time per instance**               |

## Hosting options (inputs to the R4 decision in §5)

- **Cold start rules out naive scale-to-zero.** 21 s to become ready means a class can't wait on a cold instance. Either keep one instance on, or start it on a schedule / on demand ahead of use; the cost of an always-on 2 vCPU / 4 GB box is the upper bound.
- **Fly.io** ([docs.fly.io/about/pricing](https://docs.fly.io/about/pricing/), fetched 2026-09-29): `performance-2x` 4 GB ≈ **$58/month** always-on; 8 GB ≈ $117/month. A second Machine can sit stopped (rootfs $0.15/GB/month) and start for class hours on a schedule.
- **Cloud Run**, 2 vCPU / 4 GiB with min-instances = 1, CPU always allocated:
  - At the rates quoted by third-party trackers in 2026 (≈ $0.000024/vCPU-s, $0.0000025/GiB-s; the official page didn't render for us) that's about **$150/month** before the free tier.
  - Instance-based billing is somewhat cheaper. **Confirm in the GCP calculator before choosing it.**
  - Cloud Run's advantages (autoscaling, request-based scale-out) matter less because each new instance needs 21 s anyway.
- **Upstream's production** runs Cloud Run with 2 vCPU / 8 GiB, concurrency 3, and min-instances 5 (`.cloud_build/dart_services.yaml`). That's sized for dartpad.dev's global traffic, and it confirms the ~2 GB per concurrent client we measured.
- **Rough capacity:** 1 instance ≈ 1.4 compiles/s. A class of 60 all pressing Run at once drains in ≈ 45 s on one instance, ≈ 22 s on two. Hot reloads are spread out in practice. So: two Machines during Live Class or scheduled class hours, one otherwise. The content-hash compile cache in doc 13 absorbs "everyone runs the same starter code" bursts.

## Consequences

### Security (R4 must do these)

R4 additions (security review):

- The compiler process runs as user `dartpad` with a scrubbed environment, so the token can't be read through `file:` imports.
- Caddy serves the three frame artifacts from disk, pre-gzipped, so downloads don't occupy compile slots. Cloud Run concurrency is 40.
- The token must match `^[A-Za-z0-9_-]{16,}$`, because Caddy substitutes it into the config.

- dart_services has **no auth** and sends `Access-Control-Allow-Origin: *`.
- Put a small reverse proxy in the same container/Machine (Caddy or similar):
  - `/artifacts/*` is public, with `Cache-Control: public, max-age=31536000, immutable` per pin;
  - `/api/v3/{compileNewDDC,compileNewDDCReload,analyze,format,complete,document,version}` requires a shared secret header that only the Next.js `/api/code/*` routes send (`COMPILE_SERVICE_TOKEN`, server-only env);
  - everything else returns 404.
- Rate limits and size caps stay in Next.js (doc 13 §1).

### Run the image with `bin/server` as the entrypoint

The base image's `ENTRYPOINT` is `flutter`; upstream's Cloud Run deploy overrides it the same way. Set `BOT=true` (already in the base image) so the flutter tool never tries `git fetch` at runtime.

### The run frame must serve Flutter's font assets

The spike's empty `FontManifest.json` renders icons as boxes. The frame host must also send `Access-Control-Allow-Origin: *` on its static files, because the frame's opaque origin makes even its own fetches cross-origin.

### CanvasKit is self-hosted on the run-frame origin (R4)

The spike loaded CanvasKit from `www.gstatic.com/flutter-canvaskit/<engine>/`. R4 serves it from the frame origin instead.

- `run-frame/build.mjs` fetches the four files for the pinned engine once, at build time, into `run-frame/.cache` (not committed). The files are `canvaskit.{js,wasm}` and `chromium/canvaskit.{js,wasm}`, about 13 MB.
- The build then ships them as `canvaskit/`.
- **Why:** every fresh browser otherwise re-downloads about 7 MB cross-origin before the first frame. On slow links this blew the e2e start budget. Self-hosting also keeps gstatic out of the frame CSP's `script-src`/`connect-src`, and the files can't drift from the pin.

### Building needs a decent network

The Flutter SDK plus pub downloads are about 1–1.5 GB. Build in CI (GitHub Actions → registry → host), not on a laptop. For slow links, `spikes/r0-compile/storage-mirror.mjs` makes the storage downloads resumable.

### The old path goes away

The per-run `flutter build web` path (`lib/runner/flutter-compiler.ts`, `app/api/compile`, `app/api/preview`) was deleted in R3 (commit `01df00e`), ahead of R4.5. R4.5 confirmed nothing in `app/`, `components/` or `lib/` builds or runs Dart in-process (`docs/verification/R4/old-preview-path-removed.txt`).

## Alternatives considered

- **FlutterLite** (regex/AST renderer, ADR-001): not real Flutter. It violates non-negotiable #1. Rejected.
- **`flutter build web` per run** (today): 10–40 s, no hot reload, can't run on Vercel. Rejected.
- **Using dartpad.dev's hosted backend:** no SLA, no pin control, and it breaks when they upgrade. Rejected.
- **Hosting on Fly.io, an Oracle Always Free VM or Hugging Face Spaces:** see §5; Cloud Run chosen at R4.
