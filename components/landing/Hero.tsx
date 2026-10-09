'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRef, useState, useSyncExternalStore } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const ForgeScene = dynamic(() => import('./ForgeScene'), {
  ssr: false,
  loading: () => <SceneFallback />,
});

function SceneFallback() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex items-center justify-center"
    >
      <div className="heat-glow absolute inset-x-0 bottom-0 h-1/2" />
      <div className="h-[58%] w-[30%] min-w-36 rounded-[28px] border border-line bg-surface/60" />
    </div>
  );
}

const reducedQuery = '(prefers-reduced-motion: reduce)';
function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(reducedQuery);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(reducedQuery).matches,
    () => false
  );
}

export function Hero({ signedInHref }: { signedInHref: string | null }) {
  const root = useRef<HTMLElement>(null);
  const headline = useRef<HTMLHeadingElement>(null);
  const spread = useRef(0);
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);

  useGSAP(
    () => {
      if (reduced) {
        spread.current = 1;
        setReady(true);
        return;
      }
      const split = SplitText.create(headline.current!, {
        type: 'chars,words',
      });
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      // The one orchestrated moment: the metal comes out of the fire.
      tl.from(split.chars, {
        color: '#ff6a2b',
        textShadow: '0 0 28px rgba(255,106,43,0.9)',
        yPercent: 18,
        opacity: 0,
        duration: 1.1,
        stagger: 0.035,
      })
        .to(spread, { current: 1, duration: 1.8, ease: 'expo.out' }, 0.15)
        .from(
          '[data-hero-fade]',
          { opacity: 0, y: 14, duration: 0.8, stagger: 0.08 },
          0.55
        )
        .add(() => setReady(true));

      // Scrolling away presses the widget tree back into one phone.
      gsap.to(spread, {
        current: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: 'bottom 30%',
          scrub: 0.6,
        },
      });
      return () => split.revert();
    },
    { scope: root, dependencies: [reduced] }
  );

  return (
    <section
      ref={root}
      className="relative isolate overflow-hidden border-b border-line/60"
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[55%] heat-glow opacity-60" />
      <div className="mx-auto grid min-h-[calc(100svh-4rem)] w-full max-w-[1320px] items-center gap-6 px-4 pb-10 pt-8 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-16">
        <div className="relative z-10 max-w-[640px]">
          <h1
            ref={headline}
            className="text-[clamp(64px,11vw,148px)] font-[850] leading-[0.86] tracking-[-0.01em] text-text"
            style={{ fontVariationSettings: '"opsz" 72' }}
          >
            From slides
            <br />
            to skill.
          </h1>
          <p
            data-hero-fade
            className="mt-7 max-w-[34rem] text-[19px] leading-relaxed text-muted"
          >
            4RGE turns your teacher&apos;s own Flutter and Dart lectures into
            plain explanations, examples you can run, and practice that checks
            itself. A tutor stays next to you the whole time. It gives hints,
            not answers.
          </p>
          <div
            data-hero-fade
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            {signedInHref ? (
              <Link
                href={signedInHref}
                className={cn(buttonVariants({ variant: 'heat', size: 'lg' }))}
              >
                Open 4RGE
              </Link>
            ) : (
              <>
                <Link
                  href="/signup"
                  className={cn(
                    buttonVariants({ variant: 'heat', size: 'lg' })
                  )}
                >
                  Join your class
                </Link>
                <Link
                  href="/signup?role=teacher"
                  className={cn(
                    buttonVariants({ variant: 'steel', size: 'lg' })
                  )}
                >
                  I teach a course
                </Link>
              </>
            )}
          </div>
          <p data-hero-fade className="mt-5 text-[14px] text-faint">
            Runs in your browser. Nothing to install.
          </p>
        </div>
        <div
          className={cn(
            'relative h-[min(64svh,620px)] min-h-[360px] w-full transition-opacity duration-700',
            ready || reduced ? 'opacity-100' : 'opacity-95'
          )}
        >
          <ForgeScene spread={spread} reduced={reduced} />
          <p className="sr-only">
            A Flutter screen shown as its widget tree: MaterialApp, then
            Scaffold, then Center, then a Text that says Hello World.
          </p>
        </div>
      </div>
    </section>
  );
}
