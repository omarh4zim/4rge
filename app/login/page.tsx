import { Suspense } from 'react';
import { AuthCard } from '@/components/auth/AuthCard';
import type { Metadata } from 'next';
import { Terminal, Code2, Zap } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Sign In | 4RGE',
  description: 'Sign in to 4RGE. The zero-setup execution environment.',
};

export default function LoginPage() {
  return (
    <div className="min-h-screen flex w-full bg-black font-sans selection:bg-[#00F0FF] selection:text-black">
      {/* Left Column: Brand & Value Prop */}
      <div className="hidden lg:flex flex-col flex-1 relative border-r-2 border-zinc-800 overflow-hidden bg-zinc-950 p-12 justify-between">
        <div className="absolute inset-0 bg-[url('/noise.svg')] opacity-10 mix-blend-overlay pointer-events-none z-0"></div>
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080801a_1px,transparent_1px),linear-gradient(to_bottom,#8080801a_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none z-0"></div>

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center bg-[#00F0FF] text-black font-black font-mono shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] border-2 border-transparent">
            4R
          </div>
          <span className="text-white font-black text-2xl tracking-widest uppercase font-mono">
            4RGE DEV
          </span>
        </div>

        <div className="relative z-10 space-y-8 max-w-lg mt-12">
          <h1 className="text-5xl font-black text-white uppercase leading-[1.1] tracking-tighter">
            Zero-Setup{' '}
            <span className="text-[#00F0FF] inline-block -rotate-2 transform">
              Flutter
            </span>{' '}
            in the browser.
          </h1>

          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-[#FF0055]/20 border border-[#FF0055] text-[#FF0055]">
                <Terminal className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-white font-bold font-mono tracking-wider uppercase mb-1">
                  Headless Grading
                </h3>
                <p className="text-zinc-400 text-sm">
                  Graded by running real dart test / flutter test on an isolated
                  runner. Instant feedback loop.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-2 bg-[#00FF66]/20 border border-[#00FF66] text-[#00FF66]">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-white font-bold font-mono tracking-wider uppercase mb-1">
                  Interactive Curriculum
                </h3>
                <p className="text-zinc-400 text-sm">
                  Custom curriculum engine specifically crafted for Mobile
                  Application Programming.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-2 bg-[#00F0FF]/20 border border-[#00F0FF] text-[#00F0FF]">
                <Code2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-white font-bold font-mono tracking-wider uppercase mb-1">
                  Write Code. Not Config.
                </h3>
                <p className="text-zinc-400 text-sm">
                  Say goodbye to SDK setup, PATH variables, and Android Studio
                  crashes.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Decorative Code Block */}
        <div className="relative z-10 mt-12 border-2 border-zinc-800 bg-black p-4 font-mono text-xs text-zinc-500 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex gap-2 mb-3 border-b-2 border-zinc-800 pb-2 border-dashed">
            <div className="w-2 h-2 rounded-full bg-[#FF0055]"></div>
            <div className="w-2 h-2 rounded-full bg-[#F59E0B]"></div>
            <div className="w-2 h-2 rounded-full bg-[#00FF66]"></div>
          </div>
          <p className="text-[#00F0FF]">
            $ flutter run -d web-server --web-port=3000
          </p>
          <p className="text-zinc-400">Launching 4RGE engine...</p>
          <p className="text-zinc-400">Compiling application for the Web...</p>
          <p className="text-[#00FF66]">✓ Built flutter_bootstrap.js (24ms)</p>
          <p className="text-white animate-pulse">_</p>
        </div>
      </div>

      {/* Right Column: Auth Card */}
      <div className="flex flex-1 flex-col justify-center items-center p-6 relative overflow-hidden bg-black">
        <div className="absolute inset-0 bg-[url('/noise.svg')] opacity-5 pointer-events-none mix-blend-overlay z-0"></div>
        <div className="w-full max-w-md relative z-10">
          <Suspense
            fallback={
              <div className="text-zinc-400 font-mono text-sm">
                Loading session...
              </div>
            }
          >
            <AuthCard />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
