import { describe, expect, it } from 'vitest';
import { aiBackAt, dailyAllowanceMessage } from '@/lib/ai/reset';

describe('when the free AI allowance comes back', () => {
  it('is the next midnight in Pacific time, shown in local time', () => {
    // 2026-10-09 20:15 UTC is 13:15 in Los Angeles (PDT, UTC-7).
    const now = new Date('2026-10-09T20:15:30Z');
    const back = new Date('2026-10-10T07:00:00Z'); // midnight PDT
    expect(aiBackAt(now)).toBe(
      back.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    );
  });

  it('works in winter time too (PST, UTC-8)', () => {
    const now = new Date('2026-12-01T02:00:00Z'); // 18:00 PST on Nov 30
    const back = new Date('2026-12-01T08:00:00Z');
    expect(aiBackAt(now)).toBe(
      back.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    );
  });

  it('says what still works', () => {
    expect(dailyAllowanceMessage(new Date('2026-10-09T20:15:30Z'))).toMatch(
      /^Today's free AI allowance is used up\. It's back at .+; Checks, hints and practice still work\.$/
    );
  });
});
