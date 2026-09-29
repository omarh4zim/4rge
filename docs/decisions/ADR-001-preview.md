# ADR 001: Preview Engine (FlutterLite vs DartPad)

**Status:** Proposed (Spike S1 Complete)
**Context:** We need a way to render beginner student UI code (Quests 1-12) in the browser instantly (<300ms) to provide a hot-reload-like experience and allow for client-side widget-tree assertions.
**Decision:** We will proceed with Tier 1: **FlutterLite**. The Phase 0 spike proved that it is feasible to parse a restricted subset of Dart into an AST and render it using a React component mapping (e.g. `MaterialApp` -> `div.phone-frame`).
**Consequences:**

- We must strictly maintain an allowlist of supported widgets.
- We will need to write a robust parser (likely tree-sitter WASM) instead of the naive string matching used in the spike.
- Testing becomes easier via AST traversal.
