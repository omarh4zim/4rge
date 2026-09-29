# 4RGE — Docs

Start with `../CLAUDE.md` (standing rules), then `REBUILD-PLAN.md` (what to build, in order).

| File                                                   | Purpose                                                       |
| ------------------------------------------------------ | ------------------------------------------------------------- |
| [REBUILD-PLAN.md](REBUILD-PLAN.md)                     | **Phases R0 → R9**, tasks, Definition of Done, 👤 human steps |
| [00-vision.md](00-vision.md)                           | Product, account types, public vs private courses             |
| [01-architecture.md](01-architecture.md)               | Topology, route map, repo layout, what's superseded           |
| [03-curriculum.md](03-curriculum.md)                   | The public "Dart & Flutter Foundations" course                |
| [04-gamification.md](04-gamification.md)               | XP, levels, streaks, achievements, leaderboards               |
| [05-ux-ui-spec.md](05-ux-ui-spec.md)                   | Design tokens, nav by role, every screen                      |
| [06-database.md](06-database.md)                       | Schema v2, RLS, RPCs, v1 → v2 migration                       |
| [07-security.md](07-security.md)                       | Threat model and rules                                        |
| [08-testing-qa.md](08-testing-qa.md)                   | Test levels, critical E2E flows, CI gates                     |
| [09-deployment.md](09-deployment.md)                   | Environments, env vars, human setup, launch checklist         |
| [10-content-authoring.md](10-content-authoring.md)     | Quest file format and quality bar                             |
| [11-auth-and-onboarding.md](11-auth-and-onboarding.md) | Login, signup, verify, onboarding, gates                      |
| [12-teaching.md](12-teaching.md)                       | Teach area, builder, validation gate, Live Class, insights    |
| [13-sandbox-and-compile.md](13-sandbox-and-compile.md) | Sandbox, compile service, run frame, grading runner           |
| `decisions/`                                           | ADRs (written from R0 on)                                     |
| `verification/R<n>/`                                   | Screenshots + REPORT.md per phase                             |
| `archive/`                                             | Superseded plans. Don't follow.                               |

Claude Code extras live in `../.claude/`: skills (`verify-phase`, `supabase-migration`, `ui-component`, `write-quest`, `code-runner-change`) and subagents (`verifier`, `security-reviewer`).
