/**
 * When the Gemini free tier's daily allowance comes back: requests-per-day
 * quotas reset at midnight Pacific time (ai.google.dev/gemini-api/docs/rate-limits).
 * Shown in the viewer's own time, e.g. "10:00 AM".
 */
export function aiBackAt(now: Date = new Date()): string {
  const part = (type: string) =>
    Number(
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Los_Angeles',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hourCycle: 'h23',
      })
        .formatToParts(now)
        .find((p) => p.type === type)?.value ?? 0
    );
  const secondsPastMidnight =
    part('hour') * 3600 + part('minute') * 60 + part('second');
  const back = new Date(
    now.getTime() + (24 * 3600 - secondsPastMidnight) * 1000
  );
  back.setSeconds(0, 0);
  return back.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/** The message for a used-up daily allowance, with the local time it returns. */
export function dailyAllowanceMessage(now?: Date): string {
  return `Today's free AI allowance is used up. It's back at ${aiBackAt(now)}; Checks, hints and practice still work.`;
}
