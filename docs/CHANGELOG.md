# Changelog

<!-- Agents: append one line per completed task: YYYY-MM-DD | phase-task | what changed | agent -->

2026-09-29 | docs | Rebuild spec: public + private courses, three account types, auth/onboarding (11), teaching + Live Class (12), sandbox/compile/runner (13), schema v2 (06), REBUILD-PLAN R0–R9, CLAUDE.md, .claude skills/agents; old plan and Antigravity roles archived | Claude
2026-09-29 | R0 | Audit (current-state.md), compile spike (dart_services @8f0ff6e + Flutter 3.47.5: hot reload keeps state, frame on separate origin), ADR-003 compile service, ADR-004 auth email; verifier PASS | Claude
2026-09-29 | R1 | DB v2 live on dev: v1 → closed legacy schema, v2 schema/RLS/RPCs/storage, helpers in private schema, 117 pgTAP tests (R0 holes closed), v1→v2 data script (3 courses, 20 items, 10 quests); verifier FAIL → fixed → PASS | Claude
