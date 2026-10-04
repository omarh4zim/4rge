# Third-party code

Code copied or ported into this repo from other projects, with its license. Add an entry whenever you vendor or port code (13-sandbox-and-compile §2).

## DartPad (dart-lang/dart-pad)

- **Source:** https://github.com/dart-lang/dart-pad at commit `8f0ff6ee3599ab9b8e72a6fdca95e936b6ddbfa9` (2026-09-28)
- **License:** BSD-3-Clause, full text in `spikes/r0-compile/DARTPAD_LICENSE`
- **Used in:**
  - `spikes/r0-compile/frame/frame.html`, `frame/frame.js`: ported from `pkgs/dartpad_ui/web/frame.html|frame.js`; frame.js adds a parent-origin check
  - `spikes/r0-compile/parent/index.html`: the JS decoration is ported from `pkgs/dartpad_ui/lib/app/execution/view_factory/frame.dart`
  - `spikes/r0-compile/flutter.Dockerfile` and `services/compile/flutter.Dockerfile`: adapted from `.cloud_build/flutter/Dockerfile`
  - The compile service image is built from `pkgs/dart_services` unmodified (not vendored; see ADR-003)
  - **R4 run frame** (`run-frame/src/`), which ships the notice as `run-frame/src/LICENSE-DARTPAD.txt`:
    - `frame.html` and `frame.js` are ported from `pkgs/dartpad_ui/web/frame.html|frame.js`. `frame.js` also takes the JS decoration from `pkgs/dartpad_ui/lib/app/execution/view_factory/frame.dart`. The changes are marked "4RGE": an origin allowlist, posting to the parent origin only, and decorating inside the frame.
    - `frame/assets/` (font manifest, MaterialIcons, CupertinoIcons) is copied from `pkgs/dartpad_ui/web/frame/assets`. MaterialIcons is Apache-2.0 (Google). CupertinoIcons is MIT (Flutter authors).
    - `flutter.js` is copied from the pinned Flutter 3.47.5 SDK (`bin/cache/flutter_web_sdk/flutter_js/flutter.js`), BSD-3-Clause (Flutter authors).
    - CanvasKit (`canvaskit/` in the built frame) is fetched at build time for the pinned engine from `www.gstatic.com/flutter-canvaskit/<engine>/`. It is not committed. Skia/CanvasKit is BSD-3-Clause.

```
Copyright 2014, the Dart project authors.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:
    * Redistributions of source code must retain the above copyright
      notice, this list of conditions and the following disclaimer.
    * Redistributions in binary form must reproduce the above
      copyright notice, this list of conditions and the following
      disclaimer in the documentation and/or other materials provided
      with the distribution.
    * Neither the name of Google LLC nor the names of its
      contributors may be used to endorse or promote products derived
      from this software without specific prior written permission.
```

(Full text including the warranty disclaimer is in `spikes/r0-compile/DARTPAD_LICENSE`.)

## RequireJS 2.3.6

- `spikes/r0-compile/frame/require.js` and `run-frame/src/require.js`, copied via DartPad. MIT License, header kept in the file.
