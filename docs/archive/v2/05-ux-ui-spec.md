# 05 — UX / UI Spec

## Look & feel

**Neo-brutalist dev-studio** aesthetic (Boot.dev × Linear × Raycast, pushed toward brutalism): thick solid borders, flat color blocks, hard offset shadows instead of soft blur, high contrast. Dark-first, light theme supported. Confident and blocky, not childish — the playfulness lives in motion and copy, not in rounded/soft visuals.

## Tokens

- **Color:** bg `#0B0D12`, surface `#12151C`, elevated `#1A1E28`, border `#262B38` (brutalist border-heavy elements use `#E8EAF0` or the accent at full opacity, not the subtle border color); text `#E8EAF0`, muted `#8A92A6`; brand **Flutter-blue** `#02A8F4` (flat fill for primary actions — reserve the `#02A8F4 → #5B8CFF` gradient for hero/celebration moments only, never on buttons/borders); success `#34D399`, warning `#FBBF24`, danger `#F87171`, XP-gold `#FFC94D`.
- **Type:** UI = Inter/Geist; code + numbers/labels (XP, streak counts, quest IDs) = JetBrains Mono/Geist Mono; scale 12/14/16/20/24/32/48.
- **Borders & shadows (brutalist system):** 2px solid borders on cards, buttons, inputs — never borderless. Shadows are hard offsets, no blur: `4px 4px 0 var(--border-color-or-accent)`. Interactive press state: on `:active`, shadow collapses to `0px 0px 0` and the element translates `(4px, 4px)` — the classic "pressed into the page" brutalist button.
- **Radius:** 4 / 8 (small — brutalism stays close to square; keep 44 for the phone bezel only, that's a device metaphor not a UI chrome choice). **Spacing:** 4-pt grid.
- **Motion:** 120–240ms ease-out for micro-interactions; springs for celebration; page transitions are a fast slide/fade (<200ms); list items (curriculum nodes, leaderboard rows) stagger in (~30ms/item); async content uses skeleton blocks (bordered, matching the brutalist frame), never a bare spinner. All motion disabled under `prefers-reduced-motion`.

## App shell by role (authenticated)

One top bar on every authenticated page (Boot.dev-style), collapsing to a drawer under 1024 px.

- **Left:** logo · Dashboard · Courses · Sandbox · Leaderboard · **Teach** (teachers only).
- **Right:** "Live now" pill (when a session in one of your courses is live) · sound toggle · achievements · notification bell · Rank + Level pill · avatar menu (Profile, Settings, Sign out).
- The quest/item workspace and Live Class hide the full nav behind a slim header (breadcrumb, XP pill, back link) to maximize editor space.

## Key screens

1. **Landing (`/`):** Learn · Play · Teach story. Hero with a real (pre-compiled, cached) mini phone demo; "How it works"; a sandbox teaser; a **For teachers** section (create a course, share a code, go live, auto-grading); footer. Honest copy only: no "Trusted by" until a class has actually adopted 4RGE.
2. **Auth (`/login`, `/signup`, `/verify`, `/forgot-password`, `/reset-password`):** two-column layout (brand panel with animated terminal/code on the left, form card on the right), social buttons on top, step progress bar across signup → verify → onboarding. Spec: 11.
3. **Onboarding (`/onboarding`):** three steps: who are you (Student / Teacher / Self-learner cards) → profile (username with live availability) → first move (class code / pick a course / create a course). Spec: 11.
4. **Dashboard (`/dashboard`):** all enrolled courses as cards (progress ring, next item, due soon), live banner, XP/streak/rank strip, recent achievements. **Empty state:** two large actions, _Browse courses_ and _Enter class code_ (inline input), plus "Open the sandbox".
5. **Catalog (`/courses`):** public 4RGE courses as cards (level, length, progress if enrolled) + a prominent **Join with code** box. Private courses never appear here.
6. **Course page (`/courses/[slug]`):** header (code label, title, teacher, progress), path view (modules as sections, items as nodes: done / next / locked / due), tabs: Path · Announcements · Leaderboard. Live banner when the teacher is live.
7. **Item viewer (`/courses/[slug]/items/[id]`):** lesson (markdown, Run buttons on code blocks), material (PDF viewer + runnable examples list), practice and quest (3-pane workspace: instructions · editor · phone/tests), quiz.
8. **Sandbox (`/sandbox`):** editor · phone · console, Run / hot reload on save / Restart, templates, snippets, share. Spec: 13.
9. **Teach (`/teach`, `/teach/new`, `/teach/[courseId]`):** my courses; create wizard; course workspace tabs Content · Students · Insights · Gradebook · Announcements · Settings. Spec: 12.
10. **Live Class (`/live/[id]`):** host = sandbox + live bar; viewer = read-only mirror + Fork / Back to live + checkpoints. Spec: 12.
11. **Leaderboard (`/leaderboard`):** global and per course.
12. **Profile (`/u/[username]`):** rank, XP graph, activity heatmap, badges, public snippets.
13. **Settings (`/settings`):** Profile · Account (password, linked providers, email, account type, sessions, export, delete) · Editor (font size, theme) · Notifications · Sound.

## Phone simulator spec

- Logical size default 390×844, options 360×780 / 430×932; scales to fit pane (CSS `transform: scale`).
- Generic **Android-style** device chrome (matches Flutter's Material defaults, and is cheaper to render than a notch/island): flat top status bar (clock, wifi/signal, battery, small punch-hole camera dot), bottom system nav as a thin gesture pill (or optional back/home/recent triple-button style, toggleable). No brand marks, no skeuomorphic bezel — flat rounded-rect frame only.
- The phone is only chrome around the run frame (13); the real Flutter app handles its own taps, scrolling and ripples. The frame adds: device size picker, rotate, zoom, screenshot button, and a compiling/reloading indicator on the status bar.

## Component sourcing (agent workflow)

1. Check `components/ui` (shadcn) first.
2. For anything richer (navbar, hero, cards, command palette, stat tiles, timelines) → query **21st.dev Magic MCP**, adopt the closest, then restyle with our tokens. Record source in a comment header.
3. Never paste components with unlicensed assets; keep a `docs/THIRD_PARTY.md` list.
4. Follow the `ui-component` skill (`.claude/skills/ui-component`).

## Accessibility & inclusivity

WCAG 2.2 AA; full keyboard nav incl. editor escape (`Esc` then `Tab`); focus rings; ARIA live region for test results; color never sole signal; reduced-motion; RTL-ready (logical CSS props); high-contrast theme; min touch target 44px.

## Copy tone

Warm, short, encouraging. "Nice — your button works! Now let's make it do something." Errors explain _what_ and _what next_.

## Performance budgets

Landing LCP <2 s; workspace interactive <3 s on a mid laptop; Monaco and the run frame load lazily; Sandbox Run → phone p95 <4 s, hot reload <1.5 s.
