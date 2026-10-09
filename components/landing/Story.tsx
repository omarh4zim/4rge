'use client';

import { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { cn } from '@/lib/utils';
import { TopicRoomDemo } from './TopicRoomDemo';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const STEPS = [
  {
    title: 'Understand it',
    body: 'Each idea from the lecture, explained again in plain words. Every paragraph points back to the slide it came from, so it always matches class.',
  },
  {
    title: 'Watch the code run',
    body: "Your teacher's own examples, runnable in the browser. Step through them line by line, and guess what happens before you press Run.",
  },
  {
    title: 'Practice, and get checked',
    body: "Exercises in your teacher's style. Check runs your code for real and tells you exactly what is missing. No race, no leaderboard: just you getting it.",
  },
  {
    title: 'Ask when you are stuck',
    body: 'The tutor has read the slides and can see your code. It points you to the idea you need and lets you take the last step yourself.',
  },
];

/**
 * "How a topic works": on wide screens the demo stays pinned while the steps
 * scroll past; on phones (and with reduced motion) the steps simply stack.
 */
export function Story() {
  const root = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
        () => {
          STEPS.forEach((_, i) => {
            ScrollTrigger.create({
              trigger: `[data-step="${i}"]`,
              start: 'top 55%',
              end: 'bottom 55%',
              onToggle: (self) => self.isActive && setStep(i),
            });
          });
        }
      );
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section
      ref={root}
      aria-labelledby="story-title"
      className="border-b border-line/60"
    >
      <div className="mx-auto w-full max-w-[1320px] px-4 py-24 sm:px-8">
        <h2 id="story-title" className="max-w-3xl text-[clamp(44px,6vw,80px)]">
          One topic at a time, at your own pace.
        </h2>
        <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <ol className="space-y-6 lg:space-y-[38vh] lg:pb-[30vh]">
            {STEPS.map((s, i) => (
              <li key={s.title} data-step={i} className="lg:min-h-[22vh]">
                <h3
                  className={cn(
                    'text-[34px] transition-colors duration-500',
                    step === i ? 'text-text' : 'lg:text-faint'
                  )}
                >
                  {s.title}
                </h3>
                <p className="mt-3 max-w-md text-[17px] leading-relaxed text-muted">
                  {s.body}
                </p>
                <div className="mt-6 lg:hidden">
                  <TopicRoomDemo step={i} />
                </div>
              </li>
            ))}
          </ol>
          <div className="hidden lg:block">
            <div className="sticky top-28">
              <TopicRoomDemo step={step} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
