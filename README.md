# 4RGE

**Turns a teacher's own Flutter and Dart lectures into a personal AI tutor and practice space for every student in the class.**

[Live demo](https://4rge-lh3w.vercel.app) · Next.js · Supabase · Gemini

![4RGE landing page](docs/verification/V1/01-landing-hero-1440.png)

## What it does

A teacher uploads the lecture slides. 4RGE splits them into topics, and each topic gets three parts:

- **Understand:** plain explanations that cite the slide they came from ("Lecture 5 · slide 12").
- **Examples:** the teacher's own code, runnable in the browser, with a line-by-line walkthrough.
- **Practice:** predict the output, fix the bug, fill the gap, write it, build the screen. Every answer is checked by **compiling and running the student's code for real**, not by matching text.

A **tutor** sits next to every topic. It uses only the class's own material, and it gives hints, never the full solution.

![Topic page with the tutor](docs/verification/V5/10-tutor.png)

## How it's built

| Part | Choice |
|---|---|
| App | Next.js (App Router), React, TypeScript (strict), Tailwind CSS |
| Data and auth | Supabase: Postgres, Row Level Security, Auth, Storage |
| AI | Google Gemini, server-side only, for importing lectures, drafting exercises and the tutor |
| Running code | Dart/Flutter compiled by the public DartPad backend, run in a sandboxed frame on a separate origin |
| Editor and motion | Monaco, GSAP, react-three-fiber |
| Tests | Vitest unit tests, Playwright end-to-end tests, pgTAP tests for the database security policies |

Some design rules the code follows:

- **Classes are private.** Only the owner and enrolled students can read a class, enforced by database policies, not by hiding links.
- **Answers stay on the server.** Solutions and check code live in tables the browser can't read.
- **Student code never runs on the app's own origin.**

## Status

Work in progress. Students can join a class, learn, practise and use the tutor. Teachers can import lectures and publish content. Screenshots of every phase are in [`docs/verification`](docs/verification).

## Run it locally

Needs Node, pnpm and the Supabase CLI (with Docker).

```bash
pnpm install
supabase start
cp .env.example .env.local   # fill in the values supabase start prints, plus a Gemini API key
pnpm dev
```

Tests: `pnpm test` (unit) and `pnpm exec playwright test` (end to end, against the local stack).
