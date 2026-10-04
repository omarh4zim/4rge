# Run frame

This is the page where compiled student code runs (doc 13 §2). The app embeds it as `<iframe sandbox="allow-scripts">` from a **separate origin**, so the code can never touch the app's cookies.

- `src/` holds the frame, ported from DartPad (see `docs/THIRD_PARTY.md`). `guard.js` decides which messages are accepted.
- `build.mjs` writes `.vercel/output/` in the Vercel Build Output API layout. It produces:
  - `config.js`: the allowed app origins, the artifacts URL and the CanvasKit URL;
  - the headers: CSP with `frame-ancestors` set to the app origins, and CORS `*` because the frame's own origin is opaque.
- `serve.mjs` serves that output locally with the same headers.

## Local

```sh
pnpm frame:build   # reads RUN_FRAME_PARENT_ORIGINS + NEXT_PUBLIC_COMPILE_ARTIFACTS_URL from .env.local
pnpm frame:dev     # http://localhost:5200/frame.html
```

## 👤 Vercel (staging/prod)

Create a **second** Vercel project from this repo with these settings:

- Root Directory: `run-frame`
- Framework: Other
- Build Command: `node build.mjs`
- Output: leave the default; the build writes `.vercel/output`
- Keep "Include files outside the root directory" on, because the build reads `services/compile/pin.json`.

Env vars on that project:

| Var                                 | Value                                                               |
| ----------------------------------- | ------------------------------------------------------------------- |
| `RUN_FRAME_PARENT_ORIGINS`          | The app origin(s), comma-separated, e.g. `https://staging.4rge.dev` |
| `NEXT_PUBLIC_COMPILE_ARTIFACTS_URL` | `<compile service URL>/artifacts`                                   |

Put the frame project's URL in the app's `NEXT_PUBLIC_RUN_FRAME_ORIGIN`.

Vercel preview URLs change on every deploy, so they can't embed the frame unless you add them to `RUN_FRAME_PARENT_ORIGINS`. Use a stable staging domain for the app.
