# 04 — Gamification

Design goal: motivation from **mastery and progress**, not compulsion. No punishing guilt copy, no fake urgency.

## XP

- Graded quest, first pass: base XP by difficulty (Easy 20 / Medium 35 / Hard 50 / Boss 100). Teachers set XP per item in their own courses.
- Practice item first run 5 XP; lesson read 2 XP; material opened 0 XP (no farming by clicking).
- Bonuses: no-hints +25%, first-try +15%, under par-time +10% (max +50%). Repeats give 0 XP (idempotent via `xp_events` unique `(user_id, item_id, reason)`).
- Quizzes 10 XP; daily quest 2× XP once/day; project milestones 75 XP.

## Levels & Ranks

`level = floor(sqrt(totalXp / 50)) + 1`. Rank titles: Seedling → Sprout → Widget Apprentice → Layout Knight → State Wizard → Navigator → App Architect → Flutter Master. Each rank change = full-screen celebration + profile flair. One rank per two levels: Seedling at levels 1�2, Sprout at 3�4, � App Architect at 13�14, Flutter Master from level 15 (`lib/gamification/rank.ts`).

## Streaks

- A day counts when ≥1 graded quest or practice item is completed (user's local timezone stored in profile).
- **Streak freeze:** 1 free per week (auto-used, banked max 2). Weekend-friendly option: "skip weekends" toggle for class users.
- Gentle reminder email/push (opt-in only, max 1/day).

## Hearts (not in the rebuild; feature-flag later)

5 hearts for _failed submissions on Boss quests only_; regenerate 1/20 min or by reviewing a concept. Off by default for classes.

## Achievements (examples)

First Render · No Hints Hero · 7-Day Streak · Bug Squasher (fixed 10 failing runs) · Layout Master · Night Owl (a11y-safe, no shame for late hours) · Capstone Complete · Helper (taught via class Q&A).

## Feedback moments

Pass → confetti (respect `prefers-reduced-motion`), XP count-up, "Next Quest" pulse. Fail → encouraging message + one concrete next step (never just red X). Optional sound effects, **muted by default**.

## Social

- Leaderboards: global (all-time + weekly) and per course (teachers can hide their course leaderboard). Global boards list only users with a public profile (plus your own row, which only you see). Course boards list every member the viewer can see: in a private class that's all classmates; in a public course, only public profiles. XP earned in private classes counts toward the global board (decided in R3; the 150-XP item cap limits sock-puppet farming; revisit in R9 hardening).
- Public profile `/u/[username]` (opt-in, **off by default**, toggled in Settings → Public profile) and shared sandbox snippets (opt-in). Off means: `/u/[username]` is a 404 for everyone but you, you're not on the global boards, and your badges and activity are hidden. Your teachers and your classmates in private classes still see your name, avatar and course XP (rosters, course leaderboard). Teachers of public courses are always shown by name on their course cards.
- Live Class attendance counts toward a "Showed up" achievement; no XP for watching alone.

## Anti-abuse

Server-only XP; per-quest cooldown on retries; leaderboard excludes flagged accounts; solution-copy detection is out of scope v1.
