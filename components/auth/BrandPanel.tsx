import { LevelMark } from '@/components/ui/panel';

/**
 * Right column of the auth screens: what a topic goes through, drawn as the
 * three states of forged steel, over the glow of the forge.
 */
export function BrandPanel() {
  const states = [
    {
      level: 'new' as const,
      title: 'New',
      body: 'A topic from this week’s lecture you haven’t opened yet.',
    },
    {
      level: 'learning' as const,
      title: 'Learning',
      body: 'You’re reading, running the examples, trying the exercises.',
    },
    {
      level: 'got_it' as const,
      title: 'Got it',
      body: 'Your code passed the checks. The topic is tempered.',
    },
  ];
  return (
    <div className="steel-grain flex h-full flex-col justify-between p-12 xl:p-16">
      <div className="heat-glow pointer-events-none absolute inset-x-0 bottom-0 h-2/3 opacity-90" />
      <h2 className="relative max-w-md text-[clamp(48px,4.6vw,76px)] leading-[0.92]">
        Every topic goes through the fire.
      </h2>
      <ol className="relative space-y-6">
        {states.map((s) => (
          <li key={s.level} className="flex gap-4">
            <LevelMark level={s.level} className="mt-2" />
            <div>
              <p className="font-display text-[26px] font-extrabold leading-none">
                {s.title}
              </p>
              <p className="mt-1.5 max-w-sm text-[15px] text-muted">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
