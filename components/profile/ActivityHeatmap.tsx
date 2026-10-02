/**
 * GitHub-style activity grid: the last 53 weeks, one cell per day, shaded by
 * XP. Color is never the only signal: each cell has a text label, and a
 * total is shown underneath.
 */

const DAY_MS = 86_400_000;

function level(xp: number): number {
  if (xp <= 0) return 0;
  if (xp < 5) return 1;
  if (xp < 20) return 2;
  if (xp < 50) return 3;
  return 4;
}

const SHADES = ['bg-bg', 'bg-cyan/25', 'bg-cyan/50', 'bg-cyan/75', 'bg-cyan'];

const fmt = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export function ActivityHeatmap({
  days,
  today = new Date(),
}: {
  days: { day: string; xp: number }[];
  today?: Date;
}) {
  const byDay = new Map(days.map((d) => [d.day, d.xp]));
  const end = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  );
  // Start on the Sunday 52 weeks back so columns are whole weeks.
  const startDate = new Date(end - 52 * 7 * DAY_MS);
  const start = startDate.getTime() - startDate.getUTCDay() * DAY_MS;
  const weeks: { day: string; xp: number; future: boolean }[][] = [];
  for (let t = start; t <= end + 6 * DAY_MS; t += DAY_MS) {
    const iso = new Date(t).toISOString().slice(0, 10);
    const w = Math.floor((t - start) / (7 * DAY_MS));
    (weeks[w] ??= []).push({
      day: iso,
      xp: byDay.get(iso) ?? 0,
      future: t > end,
    });
  }
  const total = days.reduce((s, d) => s + d.xp, 0);
  const activeDays = days.filter((d) => d.xp > 0).length;

  return (
    <div className="border-2 border-border bg-surface p-4">
      <div className="overflow-x-auto">
        <div
          className="flex w-max gap-[3px]"
          role="img"
          aria-label={`${activeDays} active days and ${total} XP in the last year`}
        >
          {weeks.map((week, i) => (
            <div key={i} className="flex flex-col gap-[3px]">
              {week.map((d) =>
                d.future ? (
                  <span key={d.day} className="h-2.5 w-2.5" />
                ) : (
                  <span
                    key={d.day}
                    title={`${fmt.format(new Date(d.day))}: ${d.xp} XP`}
                    className={`h-2.5 w-2.5 border border-border/60 ${SHADES[level(d.xp)]}`}
                  />
                )
              )}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 font-mono text-xs text-muted">
        {activeDays} active day{activeDays === 1 ? '' : 's'} ·{' '}
        {total.toLocaleString()} XP in the last year
      </p>
    </div>
  );
}
