/**
 * 4RGE Landing Page — /
 *
 * Sections:
 *   1. Nav — logo, links, CTA
 *   2. Hero — headline + animated mini-phone demo + primary CTAs
 *   3. How it works — 3-step breakdown
 *   4. Built for Mobile App Development — zero-setup pitch, plain language
 *   5. Feature grid — 4 cards
 *   6. Footer — nav links, socials stubs, changelog link
 *
 * Uses Phase UI-1 tokens only. No one-off button/card styles.
 * All interactive elements have unique IDs for a11y + testing.
 */

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import type { Metadata } from 'next';
import {
  Zap,
  Code2,
  Trophy,
  CheckCircle2,
  Terminal,
  Layers,
  ArrowRight,
  Play,
  BookOpen,
  Cpu,
  Shield,
  BarChart3,
} from 'lucide-react';

export const metadata: Metadata = {
  title: '4RGE | Zero-Setup Flutter in the Browser',
  description:
    'Write Flutter code, see it run instantly. No SDK setup, no PATH variables, no Android Studio. Built for Mobile Application Programming courses.',
  openGraph: {
    title: '4RGE — Zero-Setup Flutter in the Browser',
    description:
      'Write Flutter code, see it run instantly. Headless grading, gamified progress. Built for Mobile Application Programming.',
    url: 'https://4rge.dev',
    siteName: '4RGE',
    locale: 'en_US',
    type: 'website',
  },
};

/* ─── Mini Phone Demo ─────────────────────────────────────────────── */
function MiniPhoneDemo() {
  return (
    <div className="relative mx-auto w-fit">
      {/* Glow */}
      <div
        aria-hidden
        className="absolute -inset-8 rounded-full opacity-20 blur-3xl"
        style={{
          background: 'radial-gradient(circle, #00F0FF 0%, transparent 70%)',
        }}
      />

      {/* Device shell */}
      <div className="relative w-48 h-96 border-4 border-[#262B38] bg-[#0B0D12] rounded-[24px] overflow-hidden [box-shadow:8px_8px_0px_0px_#00F0FF]">
        {/* Status bar */}
        <div className="h-6 bg-black flex items-center justify-between px-4 text-[9px] font-mono text-[#8A92A6] shrink-0">
          <span>9:41</span>
          <span>LTE ▮▮▮</span>
        </div>

        {/* App content — simulated Flutter scaffold */}
        <div className="flex-1 bg-[#1A1E28] h-full flex flex-col">
          {/* App bar */}
          <div className="h-12 bg-[#00F0FF] flex items-center px-3">
            <span className="font-mono font-black text-black text-xs uppercase tracking-widest">
              Hello Flutter
            </span>
          </div>
          {/* Body */}
          <div className="flex-1 flex flex-col items-center justify-center gap-4 p-4">
            <div className="w-16 h-16 bg-[#00FF66] [box-shadow:4px_4px_0_0_#262B38] flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-black" />
            </div>
            <div className="w-full h-2 bg-[#262B38]" />
            <div className="w-3/4 h-2 bg-[#262B38]" />
            <div className="w-full h-10 bg-[#00F0FF] flex items-center justify-center">
              <span className="font-mono text-[9px] font-bold text-black uppercase">
                RaisedButton
              </span>
            </div>
          </div>
          {/* Nav pill */}
          <div className="flex justify-center pb-2">
            <div className="w-12 h-1 bg-[#8A92A6] rounded-full" />
          </div>
        </div>
      </div>

      {/* XP pop — floats top-right */}
      <div
        aria-hidden
        className="absolute -top-3 -right-6 bg-[#FFC94D] text-black font-mono font-black text-xs px-2 py-1 border-2 border-[#262B38] [box-shadow:2px_2px_0_0_#262B38] rotate-6"
      >
        +35 XP
      </div>

      {/* Test pass — floats bottom-left */}
      <div
        aria-hidden
        className="absolute -bottom-3 -left-8 bg-[#00FF66] text-black font-mono font-black text-[9px] px-2 py-1 border-2 border-[#262B38] [box-shadow:2px_2px_0_0_#262B38] -rotate-3"
      >
        ✓ 3/3 tests pass
      </div>
    </div>
  );
}

/* ─── Code Snippet ────────────────────────────────────────────────── */
function CodeSnippet() {
  return (
    <div className="border-2 border-[#262B38] bg-[#0B0D12] [box-shadow:var(--shadow-brutal-cyan)] overflow-hidden w-full max-w-sm">
      {/* Window chrome */}
      <div className="flex items-center gap-1.5 px-4 py-2 border-b-2 border-[#262B38] bg-[#12151C]">
        <div className="w-2.5 h-2.5 bg-[#FF0055]" />
        <div className="w-2.5 h-2.5 bg-[#FFC94D]" />
        <div className="w-2.5 h-2.5 bg-[#00FF66]" />
        <span className="ml-2 font-mono text-[9px] text-[#8A92A6] uppercase tracking-widest">
          main.dart
        </span>
      </div>
      {/* Code */}
      <pre className="p-4 font-mono text-[11px] leading-loose overflow-x-auto">
        <span className="text-[#00F0FF]">import </span>
        <span className="text-[#E8EAF0]">
          &apos;package:flutter/material.dart&apos;;
        </span>
        {'\n\n'}
        <span className="text-[#00F0FF]">void </span>
        <span className="text-[#00FF66]">main</span>
        <span className="text-[#E8EAF0]">() {'{'}</span>
        {'\n  '}
        <span className="text-[#E8EAF0]">runApp(</span>
        <span className="text-[#00FF66]">MyApp</span>
        <span className="text-[#E8EAF0]">());</span>
        {'\n'}
        <span className="text-[#E8EAF0]">{'}'}</span>
        {'\n\n'}
        <span className="text-[#8A92A6]">{'// ✓ compiled in 42ms'}</span>
        {'\n'}
        <span className="text-[#00FF66] animate-pulse">_</span>
      </pre>
    </div>
  );
}

/* ─── Feature Card ────────────────────────────────────────────────── */
function FeatureCard({
  icon: Icon,
  title,
  description,
  accent,
}: {
  icon: typeof Zap;
  title: string;
  description: string;
  accent: string;
}) {
  return (
    <Card variant="default">
      <CardContent className="pt-5">
        <div
          className="w-10 h-10 flex items-center justify-center border-2 mb-4"
          style={{
            borderColor: accent,
            color: accent,
            backgroundColor: `${accent}15`,
          }}
        >
          <Icon className="w-5 h-5" aria-hidden />
        </div>
        <h3 className="font-black text-sm uppercase tracking-tight text-[#E8EAF0] mb-2">
          {title}
        </h3>
        <p className="text-sm text-[#8A92A6] leading-relaxed">{description}</p>
      </CardContent>
    </Card>
  );
}

/* ─── Step Card ───────────────────────────────────────────────────── */
function StepCard({
  step,
  title,
  description,
  accent,
}: {
  step: string;
  title: string;
  description: string;
  accent: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div
        className="w-10 h-10 flex items-center justify-center border-2 font-mono font-black text-sm [box-shadow:4px_4px_0_0_currentColor]"
        style={{ borderColor: accent, color: accent }}
      >
        {step}
      </div>
      <div>
        <h3 className="font-black text-base uppercase tracking-tight text-[#E8EAF0] mb-1">
          {title}
        </h3>
        <p className="text-sm text-[#8A92A6] leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

/* ─── Page ────────────────────────────────────────────────────────── */
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#E8EAF0] font-sans selection:bg-[#00F0FF] selection:text-black">
      {/* ── Nav ──────────────────────────────────────────────────── */}
      <nav
        id="landing-nav"
        className="sticky top-0 z-50 flex items-center justify-between h-14 px-6 border-b-2 border-[#262B38] bg-[#0B0D12]/95 backdrop-blur-sm"
        aria-label="Main navigation"
      >
        <Link
          href="/"
          className="flex items-center gap-3"
          aria-label="4RGE home"
        >
          <span className="flex items-center justify-center w-8 h-8 bg-[#00F0FF] text-black font-black font-mono text-xs border-2 border-transparent [box-shadow:2px_2px_0_0_#fff] hover:[box-shadow:3px_3px_0_0_#fff] transition-all press-down">
            4R
          </span>
          <span className="font-black text-sm uppercase tracking-widest hidden sm:block">
            4RGE DEV
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            id="nav-link-about"
            href="/about"
            className="hidden md:block font-mono text-xs uppercase tracking-widest text-[#8A92A6] hover:text-[#E8EAF0] transition-colors"
          >
            About
          </Link>
          <Link
            id="nav-link-changelog"
            href="/changelog"
            className="hidden md:block font-mono text-xs uppercase tracking-widest text-[#8A92A6] hover:text-[#E8EAF0] transition-colors"
          >
            Changelog
          </Link>
          <Link id="nav-link-login" href="/login">
            <Button id="nav-btn-login" variant="secondary" size="sm">
              Sign In
            </Button>
          </Link>
          <Link id="nav-link-signup" href="/login">
            <Button id="nav-btn-start" variant="primary" size="sm">
              Start Free
            </Button>
          </Link>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section
        id="hero"
        aria-labelledby="hero-heading"
        className="relative overflow-hidden"
      >
        {/* Dot grid bg */}
        <div
          aria-hidden
          className="absolute inset-0 bg-dot-grid opacity-40 pointer-events-none"
        />
        {/* Cyan glow */}
        <div
          aria-hidden
          className="absolute top-0 right-0 w-96 h-96 opacity-10 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at top right, #00F0FF, transparent 70%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-6 py-24 grid lg:grid-cols-2 gap-16 items-center">
          {/* Left: text */}
          <div className="flex flex-col gap-6">
            <Badge variant="green" size="md" className="w-fit gap-2">
              <span
                className="w-1.5 h-1.5 bg-[#00FF66] rounded-full animate-pulse inline-block"
                aria-hidden
              />
              Execution Engine Online
            </Badge>

            <h1
              id="hero-heading"
              className="text-5xl sm:text-6xl lg:text-7xl font-black uppercase leading-[0.95] tracking-tighter"
            >
              Zero-Setup <span className="text-[#00F0FF]">Flutter</span>
              <br />
              in the{' '}
              <span
                className="relative inline-block"
                style={{ textShadow: '0 0 40px rgba(0,255,102,0.4)' }}
              >
                browser.
              </span>
            </h1>

            <p className="text-[#8A92A6] text-lg leading-relaxed max-w-lg">
              Write Flutter code and see it compile instantly. No SDK setup, no
              PATH variables, no Android Studio. Just code and a grade.
            </p>

            <div className="flex flex-col sm:flex-row items-start gap-3 pt-2">
              <Link id="hero-cta-primary" href="/login">
                <Button
                  id="hero-btn-start"
                  variant="primary"
                  size="lg"
                  className="gap-2"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden />
                  Start Coding Free
                </Button>
              </Link>
              <Link id="hero-cta-secondary" href="#how-it-works">
                <Button
                  id="hero-btn-learn"
                  variant="outline"
                  size="lg"
                  className="gap-2"
                >
                  How it works
                  <ArrowRight className="w-4 h-4" aria-hidden />
                </Button>
              </Link>
            </div>

            {/* Social proof strip */}
            <div className="flex items-center gap-4 pt-2 border-t-2 border-[#262B38] border-dashed mt-2">
              <span className="font-mono text-[10px] text-[#8A92A6] uppercase tracking-widest">
                Built for
              </span>
              <Badge variant="default" size="sm">
                Mobile Application Programming
              </Badge>
            </div>
          </div>

          {/* Right: mini phone + code snippet */}
          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center justify-center gap-8 lg:gap-12">
            <MiniPhoneDemo />
            <CodeSnippet />
          </div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────────── */}
      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="border-t-2 border-[#262B38] py-24"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="mb-14">
            <Badge variant="cyan" size="md" className="mb-4">
              Process
            </Badge>
            <h2
              id="how-heading"
              className="text-4xl sm:text-5xl font-black uppercase tracking-tighter leading-tight"
            >
              Three steps.
              <br />
              <span className="text-[#8A92A6] font-normal normal-case text-2xl sm:text-3xl tracking-normal">
                That&apos;s literally it.
              </span>
            </h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-px bg-[#262B38]">
            {/* Each step has its own bg to show the divider */}
            <div className="bg-[#0B0D12] p-8">
              <StepCard
                step="01"
                title="Open a Quest"
                description="Pick a quest from the curriculum map. Your code editor loads with starter code and a brief. No install required."
                accent="#00F0FF"
              />
            </div>
            <div className="bg-[#0B0D12] p-8">
              <StepCard
                step="02"
                title="Write Flutter Code"
                description="Edit Dart directly in Monaco. For UI quests, hit Run Preview and see your widget render live on a simulated phone."
                accent="#00FF66"
              />
            </div>
            <div className="bg-[#0B0D12] p-8">
              <StepCard
                step="03"
                title="Submit &amp; Get Graded"
                description="Hit Submit. The grader runs your code against automated tests in under 2 seconds. XP is awarded server-side the moment you pass."
                accent="#FFC94D"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Built for University Courses ───────────────────────── */}
      <section
        id="for-courses"
        aria-labelledby="course-heading"
        className="border-t-2 border-[#262B38] bg-[#12151C] py-24"
      >
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
          {/* Terminal callout */}
          <div className="border-2 border-[#262B38] bg-[#0B0D12] [box-shadow:var(--shadow-brutal-green)] overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b-2 border-[#262B38] bg-[#12151C]">
              <Terminal className="w-4 h-4 text-[#00FF66]" aria-hidden />
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                professor@csc311 ~ %
              </span>
            </div>
            <div className="p-6 font-mono text-sm space-y-3">
              <p>
                <span className="text-[#8A92A6]">$</span>{' '}
                <span className="text-[#00F0FF]">flutter doctor</span>
              </p>
              <div className="border-l-2 border-[#FF0055] pl-4 text-[#FF0055] text-xs space-y-1">
                <p>✗ Android toolchain not installed</p>
                <p>✗ Xcode — not installed</p>
                <p>✗ VS Code not installed</p>
                <p>✗ Missing JDK &amp; Android SDK</p>
                <p className="text-[#8A92A6] pt-1">
                  [3 hours later, first lecture over]
                </p>
              </div>
              <div className="border-t-2 border-[#262B38] border-dashed pt-4">
                <p>
                  <span className="text-[#8A92A6]">$</span>{' '}
                  <span className="text-[#00F0FF]">open</span>{' '}
                  <span className="text-[#E8EAF0]">4rge.dev/courses</span>
                </p>
                <p className="text-[#00FF66] mt-1">✓ Ready. Write code.</p>
              </div>
            </div>
          </div>

          {/* Text */}
          <div className="flex flex-col gap-6">
            <Badge variant="amber" size="md" className="w-fit">
              Built for University Courses
            </Badge>
            <h2
              id="course-heading"
              className="text-4xl sm:text-5xl font-black uppercase tracking-tighter leading-tight"
            >
              Stop setting up.
              <br />
              <span className="text-[#00FF66]">Start building.</span>
            </h2>
            <p className="text-[#8A92A6] text-base leading-relaxed">
              Every semester, students burn the first week on Flutter SDK setup.
              4RGE eliminates that entirely. Students open a browser, write Dart
              code, and see it run — in the same session as the first lecture.
            </p>
            <ul className="space-y-3">
              {[
                'No Android Studio. No Xcode. No PATH.',
                'Automated grading with test assertions per quest.',
                'XP and streak system to keep students engaged.',
                'Professor dashboard to monitor class progress.',
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-sm text-[#E8EAF0]"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-[#00FF66] shrink-0 mt-0.5"
                    aria-hidden
                  />
                  {item}
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Link id="course-cta" href="/login">
                <Button
                  id="course-btn"
                  variant="success"
                  size="md"
                  className="gap-2"
                >
                  <BookOpen className="w-4 h-4" aria-hidden />
                  Start Learning on 4RGE
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Feature Grid ─────────────────────────────────────────── */}
      <section
        id="features"
        aria-labelledby="features-heading"
        className="border-t-2 border-[#262B38] py-24"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="mb-14">
            <Badge variant="cyan" size="md" className="mb-4">
              Platform
            </Badge>
            <h2
              id="features-heading"
              className="text-4xl sm:text-5xl font-black uppercase tracking-tighter"
            >
              What&apos;s under the hood.
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <FeatureCard
              icon={Cpu}
              title="Real Flutter Engine"
              description="We compile and run actual Flutter code — not a simulator. Your widget tree is the real thing."
              accent="#00F0FF"
            />
            <FeatureCard
              icon={Zap}
              title="Zero Setup"
              description="One URL. No installs, no config, no SDKs. Works on any OS, any browser, on day one."
              accent="#00FF66"
            />
            <FeatureCard
              icon={Trophy}
              title="Gamified Progress"
              description="XP rewards, daily streaks, leaderboard rankings, and achievement badges. Progress feels like a game."
              accent="#FFC94D"
            />
            <FeatureCard
              icon={Shield}
              title="Instant Grading"
              description="Graded by running real dart test / flutter test on an isolated runner. No cheating."
              accent="#FF0055"
            />
            <FeatureCard
              icon={Layers}
              title="Dual-Track Quests"
              description="Track A tests Dart logic with a terminal test runner. Track B renders Flutter UI with a live phone preview."
              accent="#00F0FF"
            />
            <FeatureCard
              icon={Code2}
              title="Monaco Editor"
              description="The same editor powering VS Code. Syntax highlighting, autocomplete, and keyboard shortcuts included."
              accent="#00FF66"
            />
            <FeatureCard
              icon={BarChart3}
              title="Professor Dashboard"
              description="Monitor class completion rates, streak trends, and quest-level analytics in real time."
              accent="#FFC94D"
            />
            <FeatureCard
              icon={CheckCircle2}
              title="Test-First Design"
              description="Every quest ships with pre-written test assertions. Students know exactly what they need to pass."
              accent="#00FF66"
            />
          </div>
        </div>
      </section>

      {/* ── Final CTA Banner ──────────────────────────────────────── */}
      <section
        id="cta-banner"
        aria-labelledby="cta-heading"
        className="border-t-2 border-[#262B38] bg-[#12151C] py-24"
      >
        <div className="max-w-3xl mx-auto px-6 text-center flex flex-col items-center gap-6">
          <Badge variant="green" size="md">
            Free Access
          </Badge>
          <h2
            id="cta-heading"
            className="text-4xl sm:text-5xl font-black uppercase tracking-tighter"
          >
            Ready to write code?
          </h2>
          <p className="text-[#8A92A6] text-lg max-w-lg">
            No credit card. No waitlist. Open your browser and start building
            Flutter in the first 30 seconds.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link id="final-cta-primary" href="/login">
              <Button
                id="final-btn-start"
                variant="primary"
                size="lg"
                className="gap-2 min-w-48"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden />
                Start for Free
              </Button>
            </Link>
            <Link id="final-cta-secondary" href="/about">
              <Button
                id="final-btn-about"
                variant="outline"
                size="lg"
                className="min-w-36"
              >
                Learn More
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────── */}
      <footer
        id="landing-footer"
        className="border-t-2 border-[#262B38] bg-[#0B0D12] py-12"
        role="contentinfo"
      >
        <div className="max-w-7xl mx-auto px-6 grid sm:grid-cols-3 gap-8">
          {/* Brand */}
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 w-fit"
              aria-label="4RGE home"
            >
              <span className="flex items-center justify-center w-8 h-8 bg-[#00F0FF] text-black font-black font-mono text-xs border-2 border-transparent [box-shadow:2px_2px_0_0_#fff]">
                4R
              </span>
              <span className="font-black text-sm uppercase tracking-widest">
                4RGE DEV
              </span>
            </Link>
            <p className="text-xs text-[#8A92A6] leading-relaxed max-w-xs">
              The zero-setup Flutter execution environment for Mobile
              Application Programming courses.
            </p>
          </div>

          {/* Product links */}
          <nav aria-label="Product links">
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3">
              Product
            </p>
            <ul className="space-y-2">
              {[
                { label: 'Dashboard', href: '/dashboard' },
                { label: 'Courses', href: '/courses' },
                { label: 'Leaderboard', href: '/leaderboard' },
                { label: 'Sandbox', href: '/sandbox' },
              ].map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-[#8A92A6] hover:text-[#00F0FF] transition-colors font-mono"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Info links */}
          <nav aria-label="Info links">
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3">
              Info
            </p>
            <ul className="space-y-2">
              {[
                { label: 'About', href: '/about' },
                { label: 'Changelog', href: '/changelog' },
                { label: 'Sign In', href: '/login' },
              ].map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-[#8A92A6] hover:text-[#00F0FF] transition-colors font-mono"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Bottom bar */}
        <div className="max-w-7xl mx-auto px-6 pt-8 mt-8 border-t-2 border-[#262B38] border-dashed flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-[10px] font-mono text-[#8A92A6] uppercase tracking-widest">
            © 2026 4RGE. Built for the classroom.
          </p>
          <div className="flex items-center gap-2">
            <Badge variant="green" size="sm">
              v0.1.0-alpha
            </Badge>
          </div>
        </div>
      </footer>
    </div>
  );
}
