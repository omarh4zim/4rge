import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Chip, Panel } from '@/components/ui/panel';
import { cn } from '@/lib/utils';

function SlideCheckCard() {
  return (
    <Panel tone="raised" className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-[13px] text-muted">
        Example on slide 21
        <Chip tone="danger" className="ml-auto">
          Doesn&apos;t compile
        </Chip>
      </div>
      <pre className="bg-[#0a101d] py-3 font-mono text-[13px] leading-[1.75]">
        <div className="px-4">
          <span className="text-faint">final void Function(String) </span>
          update;
        </div>
        <div className="px-4">const MyTextField({'{'}</div>
        <div className="bg-danger/12 px-4 shadow-[inset_3px_0_0_var(--color-danger)]">
          {'  '}required this.hint, required{' '}
          <span className="underline decoration-danger decoration-wavy underline-offset-4">
            this.onChanged
          </span>
          ,
        </div>
        <div className="px-4">{'});'}</div>
      </pre>
      <p className="border-t border-line px-4 py-3 text-[14px] text-muted">
        <span className="font-bold text-text">
          &apos;onChanged&apos; isn&apos;t a field.
        </span>{' '}
        Suggested fix: rename the field to onChanged. You approve it before
        students ever see the example.
      </p>
    </Panel>
  );
}

function PulseCard() {
  const rows = [
    { t: 'Calling setState after changing the variable', n: 14 },
    { t: 'child vs children in Column', n: 9 },
    { t: 'Passing a function without ()', n: 6 },
  ];
  return (
    <Panel tone="raised" className="p-5">
      <p className="text-[13px] text-muted">Class pulse, this week</p>
      <p className="mt-1 font-display text-[26px] font-extrabold leading-tight">
        What confused them
      </p>
      <ul className="mt-4 space-y-2.5">
        {rows.map((r) => (
          <li key={r.t} className="flex items-center gap-3">
            <span
              className="h-2 rounded-full bg-ember shadow-[0_0_10px_rgb(255_106_43/0.6)]"
              style={{ width: `${r.n * 6}px` }}
              aria-hidden="true"
            />
            <span className="text-[14.5px]">{r.t}</span>
            <span className="ml-auto text-[13px] text-muted">
              {r.n} students
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-[var(--radius-md)] border border-line bg-[#0a101d] px-3.5 py-2.5 text-[14px] text-muted">
        Suggested 10-minute recap for Thursday is ready.
      </p>
    </Panel>
  );
}

export function ForTeachers() {
  return (
    <section
      aria-labelledby="teachers-title"
      className="border-b border-line/60"
    >
      <div className="mx-auto grid w-full max-w-[1320px] gap-14 px-4 py-24 sm:px-8 lg:grid-cols-2">
        <div>
          <h2 id="teachers-title" className="text-[clamp(44px,6vw,80px)]">
            Drop in a lecture. Get a week of practice.
          </h2>
          <div className="mt-8 max-w-lg space-y-5 text-[17px] leading-relaxed text-muted">
            <p>
              Upload the slides and your class code. 4RGE splits the lecture by
              your own outline, explains each idea in plain words, writes
              exercises in your style, and compiles every example on your
              slides.
            </p>
            <p>
              You review and publish. Nothing reaches students until you do.
            </p>
            <p>
              Each week the class pulse shows what confused them and who is
              falling behind, with a short recap you can use in the next
              lecture.
            </p>
          </div>
          <Link
            href="/signup?role=teacher"
            className={cn(
              buttonVariants({ variant: 'steel', size: 'lg' }),
              'mt-9'
            )}
          >
            Set up your course
          </Link>
        </div>
        <div className="grid content-start gap-5">
          <SlideCheckCard />
          <PulseCard />
        </div>
      </div>
    </section>
  );
}
