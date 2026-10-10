# 05 — Design: "Forge"

4RGE turns raw class material into skill, the way a forge turns raw steel into a tool. The interface borrows its color meanings from steel itself.

## Color (tokens in `app/globals.css`)

| Token                  | Hex                               | Means                                                                                                   |
| ---------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `bg`                   | `#0c1322`                         | blued-steel night, the base                                                                             |
| `surface`              | `#121b2e`                         | panels                                                                                                  |
| `raised`               | `#1a2540`                         | controls, menus                                                                                         |
| `line`                 | `#2a3756`                         | borders, rules                                                                                          |
| `text`/`muted`/`faint` | `#eef2fa` / `#94a3c4` / `#63739a` | text levels                                                                                             |
| `ember`                | `#ff6a2b`                         | heat: the one action that makes something happen (Run, Check, Publish), and a topic you're **learning** |
| `temper`               | `#5e8bff`                         | tempered: a topic you **got**, a passed check, success                                                  |
| `raw`                  | `#7d89a6`                         | raw steel: a **new** topic                                                                              |
| `straw`                | `#f5c451`                         | focus rings, highlights, links                                                                          |
| `tutor`                | `#a57cf0`                         | the AI tutor's space                                                                                    |
| `danger`               | `#f2545b`                         | errors, destructive actions                                                                             |

Topic levels use the `LevelMark` diamond (an ingot): outline (new) → glowing ember (learning) → straw-to-blue temper (got it). The logo is the "anvil 4": a 4 whose crossbar is an anvil face with its horn and whose stem runs into the anvil foot, hot (straw → ember) above the face and steel below, with a straw spark where the hammer struck; beside it the stencil-stamped "4RGE". The tab icon (`app/icon.svg`, `favicon.ico`, `apple-icon.png`) is the same mark on a blued-steel square.

## Type

- **Big Shoulders** (variable, opsz) — display: page titles, section headings, big numbers. Condensed, industrial; set tight and large. Mixed case, never all caps.
- **Big Shoulders Stencil** — only the 4RGE wordmark and the 404.
- **Atkinson Hyperlegible Next** — body and UI, chosen for legibility (students who struggle read a lot here).
- **Atkinson Hyperlegible Mono** — code; 0/O and 1/l/I are unmistakable.

## Shape and depth

Radius follows hierarchy: chips 6 px, controls 10 px, panels 14 px, hero surfaces 22 px, pills for status chips. Depth is a metal bevel (1 px inner highlight) plus a deep soft shadow only on raised layers; no hard offset shadows. A faint brushed-steel grain sits on panels (`.steel-grain`).

## Motion (GSAP + react-three-fiber)

- Landing: one orchestrated moment. The headline heats letter by letter (ember → white) while the 3D widget tree (MaterialApp → Scaffold → Center → Text) spreads apart over molten light; scrolling presses it back into one phone. The story section pins the topic-room demo on wide screens.
- In the app, motion only answers an action (a topic tempering when a Check passes, panels opening).
- `prefers-reduced-motion`: no letter animation, no sparks, the scene renders once at rest; CSS animations are cut to 0.01 ms globally.
- The 3D scene stops rendering when off screen and loads after the page (dynamic import, CSS fallback).

## Components (`components/ui`)

`Button` (heat · steel · ghost · temper · danger; `pending`), `Input`/`Textarea`, `Label`/`Field`, `Panel` (steel · raised · heat · tutor · inset), `Chip`, `LevelMark`, `Skeleton`/`SkeletonPage`, `EmptyState`/`ErrorState`/`Notice`, `Tooltip`. Brand: `components/brand/Wordmark` (`Mark`, `Wordmark`).

## Voice

Plain verbs, sentence case, no filler. Buttons say exactly what happens ("Join your class", "Check", "Publish"); the result uses the same word ("Published"). Errors say what happened and how to fix it. Empty screens say what to do next. Never "XP", never a race.

## Screens

Landing (`/`), auth (`/login`, `/signup`, `/verify`, `/forgot-password`, `/reset-password`), onboarding (three steps), app shell, settings — V1. Student and teacher screens follow in V5/V6 with the same kit. Evidence: `docs/verification/V1/`.
