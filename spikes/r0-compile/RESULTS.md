# R0.2 compile spike — results (2026-09-29)

Throwaway harness. Proves the design in `docs/13-sandbox-and-compile.md` §1–2 before R4 builds it for real. Decision record: `docs/decisions/ADR-003-compile-service.md`.

## What was built

| Piece                                      | Where                                                                                                                 | Notes                                                                                                                  |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Flutter base image                         | `flutter.Dockerfile` → `gcr.io/local/flutter:3.47.5`                                                                  | Shallow clone of tag `3.47.5`, dressed up as a `stable` checkout; `BOT=true`                                           |
| Compile service                            | upstream `pkgs/dart_services/Dockerfile`, **unmodified**, at dart-pad `8f0ff6e` → `4rge/dart-services:8f0ff6e-3.47.5` | Run with `--entrypoint bin/server` (the base image's ENTRYPOINT is `flutter`)                                          |
| Run frame (origin `http://localhost:5200`) | `frame/`                                                                                                              | DartPad `frame.html` + `frame.js` (parent-origin check added) + `require.js` + `flutter.js` copied from the same image |
| Host page (origin `http://localhost:5100`) | `parent/index.html`                                                                                                   | Stands in for the app. `<iframe sandbox="allow-scripts">` gives the frame an opaque origin                             |
| Static servers                             | `serve.mjs`                                                                                                           | Two ports = two origins                                                                                                |
| Driver                                     | `run-spike.mjs`                                                                                                       | Playwright on installed Edge 154 (bundled Chromium not downloaded)                                                     |
| Numbers                                    | `measure.mjs`                                                                                                         | Fresh container per run; `docker stats` sampled throughout                                                             |
| Download mirror                            | `storage-mirror.mjs`                                                                                                  | Only needed on slow/flaky networks (see "Build notes")                                                                 |

## Proof (screenshots in `docs/verification/R0/`)

| #   | Screenshot                            | What it shows                                                                                                                                                        |
| --- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `01-counter-running.png`              | Counter template compiled by the service and running in the frame                                                                                                    |
| 2   | `02-counter-3-before-reload.png`      | After 3 taps: counter **3**, AppBar "Before reload", console `count=1..3`                                                                                            |
| 3   | `03-after-reload-counter-still-3.png` | Text edited, hot reload applied: AppBar "**After reload**", counter **still 3**                                                                                      |
| 4   | `04-console-postmessage.png`          | One more tap prints **`count=4`** (not `count=1`), which proves state survived. `print()` arrives in the parent via `postMessage`                                    |
| 5   | `05-syntax-error.png`                 | Missing `;`: HTTP 400 from the reload endpoint, readable message `main.dart:26:26: Error: Expected ';' after this.`, phone keeps the last good app (no white screen) |
| 6   | `06-spike-375px.png`                  | Same page at 375 px                                                                                                                                                  |

Driver output (`node spikes/r0-compile/run-spike.mjs`, first run). The committed screenshots come from a **second run** on the committed, Prettier-formatted files (commit `b18641d`). That run gave the same results (`count=1..4`, same compile error, no JS errors), with app start 20.6 s and hot reload 0.9 s. The per-request times in the screenshots' console (e.g. 1201 / 799 ms) are from that run.

```
browser: 154.0.8037.58
run → app started in 13314 ms (compile + frame boot)
hot reload applied in 997 ms (compile + apply)
stdout: count=1, count=2, count=3, count=4
compileErrors: main.dart:26:26: Error: Expected ';' after this.
jsErrors: []
timings: compileNewDDC 883 ms ok · compileNewDDCReload 899 ms ok · compileNewDDCReload 751 ms 400
```

The 13.3 s first boot is mostly the frame downloading `dart_sdk_new.js`, `flutter_web_new.js` and CanvasKit (from gstatic, over this ~80 KB/s link) for the first time. Compile was 0.9 s of it.

## Numbers (`node spikes/r0-compile/measure.mjs`, 8 CPU / 16 GB Docker Desktop host)

| Metric                                                   | Value                                                                            |
| -------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Server version                                           | Dart 3.13.4 · Flutter 3.47.5 · engine `af7e796e161ae0bb1ff0758c71a7105418bd9ded` |
| Container start → `/api/v3/version` answers              | **21.0 s** (analysis server warm-up)                                             |
| Full compile (`compileNewDDC`), cold (first after start) | **1611 ms**                                                                      |
| Full compile, warm (5 runs)                              | 897 / 689 / 726 / 717 / 928, median **726 ms**                                   |
| Hot-reload compile (`compileNewDDCReload`, 5 runs)       | 655 / 655 / 589 / 797 / 657, median **655 ms**                                   |
| Analyze (5 runs)                                         | 170 / 46 / 34 / 38 / 46, median **46 ms**                                        |
| Compiled user module / delta dill                        | 34 KB / 8 KB (small enough to proxy through Vercel)                              |
| Peak container memory (single client)                    | **1609 MiB**                                                                     |
| Image size                                               | 0.87 GB (`docker image inspect` Size); 3.75 GB on disk (`docker images`)         |
| Base image alone                                         | 2.98 GB on disk                                                                  |

## Findings that R4 must handle

1. **Flutter assets in the frame.** An empty `FontManifest.json` loads, but icons render as boxes (see the + button). The run frame must serve Flutter's font assets (MaterialIcons, and CupertinoIcons if allowed) under `frame/assets/`, as DartPad's frame does.
2. **CORS on the frame origin.** The frame's origin is `null`, so its own asset fetches are cross-origin. The frame host must send `Access-Control-Allow-Origin: *` for those static files.
3. **CanvasKit comes from `www.gstatic.com/flutter-canvaskit/<engine>/`.** It's an external dependency and needs a CSP entry. Self-hosting it from the pinned engine is an option in R4.
4. **Entrypoint:** run with `bin/server` as the entrypoint, not as an argument.
5. **One compile at a time per instance.** `serialize()` in `common_server.dart` queues requests, so throughput scales with instances, not threads.
6. **The service has no auth and sends `Access-Control-Allow-Origin: *`.** It also exposes `/ws` and Gemini endpoints (`generateCode`, `updateCode`, `suggestFix`). Only `/artifacts/*` may be public. `/api/*` must be reachable only from the Next.js proxy (ADR-003).
7. One `404` was logged by the browser during the first spike run. It didn't recur in a separate Run probe, so the resource wasn't identified. Most likely it's another Flutter asset request (see 1).

## Build notes (this network: ~50–85 KB/s, with drops)

- Upstream's Flutter image clones the full `stable` history (>1 GB), so we shallow-clone the tag instead.
- `flutter` runs `git fetch --tags` for its update check on every command (`flutter_tools/lib/src/version.dart:420`). On a shallow clone that hangs for hours. `BOT=true` skips it (`flutter_command_runner.dart:352`, `bot_detector.dart:45`).
- The Dart SDK download (239 MB) died after 46 min with `curl: (18)`, and Flutter's downloader gives up after 3 retries. `storage-mirror.mjs` plus `--build-arg FLUTTER_STORAGE_BASE_URL=http://host.docker.internal:5300` made it resumable. On a normal network, skip the mirror.
- Final successful build: 2046 s (base 6 steps + service 8 steps, with apt/clone layers cached).

## Reproduce

```
# 1. images (≈35 min with warm caches on a slow link; much faster normally)
docker build -f spikes/r0-compile/flutter.Dockerfile --build-arg FLUTTER_VERSION=3.47.5 -t gcr.io/local/flutter:3.47.5 spikes/r0-compile
git clone https://github.com/dart-lang/dart-pad ../_vendor/dart-pad && git -C ../_vendor/dart-pad checkout 8f0ff6ee3599ab9b8e72a6fdca95e936b6ddbfa9
docker build -f ../_vendor/dart-pad/pkgs/dart_services/Dockerfile --build-arg PROJECT_ID=local --build-arg FLUTTER_CHANNEL=3.47.5 --build-arg BUILD_SHA=8f0ff6e -t 4rge/dart-services:8f0ff6e-3.47.5 ../_vendor/dart-pad
# 2. numbers (starts the container on :8080 and leaves it running)
node spikes/r0-compile/measure.mjs
# 3. proof
docker cp $(docker create 4rge/dart-services:8f0ff6e-3.47.5):/opt/flutter/bin/cache/flutter_web_sdk/flutter_js/flutter.js spikes/r0-compile/frame/flutter.js
node spikes/r0-compile/serve.mjs &
node spikes/r0-compile/run-spike.mjs
```
