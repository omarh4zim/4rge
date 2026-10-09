# 4RGE — Docs

Start with `../CLAUDE.md` (standing rules), then `00-vision.md` (the locked product) and `V3-PLAN.md` (phases and routes).

| File                                                   | Purpose                                                       |
| ------------------------------------------------------ | ------------------------------------------------------------- |
| [00-vision.md](00-vision.md)                           | Product spec v3: practice-only tutor for one teacher's course |
| [V3-PLAN.md](V3-PLAN.md)                               | Phases V0–V7, routes, Definition of Done                      |
| [01-architecture.md](01-architecture.md)               | Runner (DartPad backend), Checks, AI (Gemini), import         |
| [05-design.md](05-design.md)                           | The Forge design system                                       |
| [06-database.md](06-database.md)                       | Schema v3, RLS, RPCs                                          |
| [07-security.md](07-security.md)                       | Threat model and rules                                        |
| [08-testing-qa.md](08-testing-qa.md)                   | Test levels and critical flows                                |
| [09-deployment.md](09-deployment.md)                   | $0 hosting, env vars, human setup                             |
| [11-auth-and-onboarding.md](11-auth-and-onboarding.md) | Login, signup, verify, onboarding, gates                      |
| `decisions/`                                           | ADRs                                                          |
| `verification/V<n>/`                                   | Screenshots + REPORT.md per phase                             |
| `archive/`                                             | Superseded plans (v1, v2). Don't follow.                      |

Claude Code extras live in `../.claude/`: skills (`verify-phase`, `supabase-migration`, `ui-component`, `code-runner-change`, `write-exercise`) and agents (`verifier`, `security-reviewer`).
