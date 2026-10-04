import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { isAllowedMessage, pickParentOrigin } =
  require('../run-frame/src/guard.js') as {
    isAllowedMessage(e: unknown, w: unknown, allowed: string[]): boolean;
    pickParentOrigin(search: string, allowed: string[]): string | null;
  };

const APP = 'https://app.4rge.dev';
const parentWin = {};
const frameWin = { origin: 'null', parent: parentWin };

describe('run frame message guard', () => {
  it('accepts a message from the direct parent on an allowed origin', () => {
    expect(
      isAllowedMessage({ source: parentWin, origin: APP }, frameWin, [APP])
    ).toBe(true);
  });

  it('ignores a foreign origin', () => {
    expect(
      isAllowedMessage(
        { source: parentWin, origin: 'https://evil.example' },
        frameWin,
        [APP]
      )
    ).toBe(false);
  });

  it('ignores a window that is not the direct parent', () => {
    expect(isAllowedMessage({ source: {}, origin: APP }, frameWin, [APP])).toBe(
      false
    );
  });

  it('refuses to run unless the frame itself has an opaque origin', () => {
    const notSandboxed = { origin: 'https://run.4rge.dev', parent: parentWin };
    expect(
      isAllowedMessage({ source: parentWin, origin: APP }, notSandboxed, [APP])
    ).toBe(false);
  });

  it('picks ?parent= only when it is on the allowlist', () => {
    expect(pickParentOrigin(`?parent=${encodeURIComponent(APP)}`, [APP])).toBe(
      APP
    );
    expect(
      pickParentOrigin(`?x=1&parent=${encodeURIComponent(APP)}`, [APP])
    ).toBe(APP);
    expect(
      pickParentOrigin('?parent=https%3A%2F%2Fevil.example', [APP])
    ).toBeNull();
    expect(pickParentOrigin('', [APP])).toBeNull();
    expect(pickParentOrigin('?parent=%E0%A4%A', [APP])).toBeNull(); // malformed escape
  });
});
