import { describe, it, expect } from 'vitest';
import { decideGate, type GateState } from '../lib/auth/gates';
import { safeNext } from '../lib/auth/safe-next';

const signedOut: GateState = {
  signedIn: false,
  emailConfirmed: false,
  profile: null,
};
const unconfirmed: GateState = {
  signedIn: true,
  emailConfirmed: false,
  profile: null,
};
const fresh: GateState = {
  signedIn: true,
  emailConfirmed: true,
  profile: { onboarded_at: null, account_type: null, is_admin: false },
};
const student: GateState = {
  signedIn: true,
  emailConfirmed: true,
  profile: {
    onboarded_at: '2026-09-30T00:00:00Z',
    account_type: 'student',
    is_admin: false,
  },
};
const teacher: GateState = {
  ...student,
  profile: {
    onboarded_at: '2026-09-30T00:00:00Z',
    account_type: 'teacher',
    is_admin: false,
  },
};
const admin: GateState = {
  ...student,
  profile: {
    onboarded_at: '2026-09-30T00:00:00Z',
    account_type: 'self_learner',
    is_admin: true,
  },
};

describe('decideGate (doc 11 order)', () => {
  it('lets anyone through public routes', () => {
    for (const p of [
      '/',
      '/about',
      '/changelog',
      '/terms',
      '/privacy',
      '/s/abc',
      '/u/jane',
      '/courses',
    ]) {
      expect(decideGate(p, signedOut)).toBeNull();
      expect(decideGate(p, fresh)).toBeNull();
    }
  });

  it('only the catalog is public, not the course pages', () => {
    expect(decideGate('/courses/mobile-apps', signedOut)).toBe(
      '/login?next=%2Fcourses%2Fmobile-apps'
    );
    expect(decideGate('/courses/x/items/y', signedOut)).toMatch(/^\/login/);
  });

  it('never gates API routes or the OAuth callback', () => {
    expect(decideGate('/api/compile', signedOut)).toBeNull();
    expect(decideGate('/auth/callback', signedOut)).toBeNull();
  });

  it('1 → 2: no session goes to /login with next (incl. query)', () => {
    expect(decideGate('/dashboard', signedOut)).toBe(
      '/login?next=%2Fdashboard'
    );
    expect(decideGate('/quest/a', signedOut, '/quest/a?tab=2')).toBe(
      '/login?next=%2Fquest%2Fa%3Ftab%3D2'
    );
    expect(decideGate('/onboarding', signedOut)).toBe(
      '/login?next=%2Fonboarding'
    );
  });

  it('3: unconfirmed email goes to /verify', () => {
    expect(decideGate('/dashboard', unconfirmed)).toBe('/verify');
    expect(decideGate('/verify', unconfirmed)).toBeNull();
  });

  it('4: not onboarded goes to /onboarding, from everywhere', () => {
    for (const p of [
      '/dashboard',
      '/settings',
      '/teach',
      '/admin',
      '/courses/some-course',
    ]) {
      expect(decideGate(p, fresh)).toBe('/onboarding');
    }
    expect(decideGate('/onboarding', fresh)).toBeNull();
  });

  it('a profile-less session counts as not onboarded', () => {
    expect(
      decideGate('/dashboard', {
        signedIn: true,
        emailConfirmed: true,
        profile: null,
      })
    ).toBe('/onboarding');
  });

  it('onboarded users leave /onboarding and the auth screens', () => {
    expect(decideGate('/onboarding', student)).toBe('/dashboard');
    expect(decideGate('/onboarding', teacher)).toBe('/teach');
    expect(decideGate('/login', student)).toBe('/dashboard');
    expect(decideGate('/signup', teacher)).toBe('/teach');
    expect(decideGate('/verify', student)).toBe('/dashboard');
    expect(decideGate('/login', fresh)).toBe('/onboarding');
  });

  it('auth screens are open when signed out', () => {
    for (const p of [
      '/login',
      '/signup',
      '/verify',
      '/forgot-password',
      '/reset-password',
    ]) {
      expect(decideGate(p, signedOut)).toBeNull();
    }
  });

  it('5: /teach needs the teacher type', () => {
    expect(decideGate('/teach', student)).toBe('/dashboard');
    expect(decideGate('/teach/new', student)).toBe('/dashboard');
    expect(decideGate('/teach', teacher)).toBeNull();
    expect(decideGate('/teacher-tips', student)).toBeNull(); // prefix match is per segment
  });

  it('6: /admin needs is_admin', () => {
    expect(decideGate('/admin', teacher)).toBe('/dashboard');
    expect(decideGate('/admin/users', admin)).toBeNull();
  });
});

describe('safeNext', () => {
  it('keeps same-origin paths', () => {
    expect(safeNext('/quest/abc?x=1')).toBe('/quest/abc?x=1');
  });
  it('rejects open redirects', () => {
    for (const bad of [
      'https://evil.com',
      '//evil.com',
      '/\\evil.com',
      '/\t/evil.com',
      'evil.com',
      '',
    ]) {
      expect(safeNext(bad)).toBe('/dashboard');
    }
    expect(safeNext(null, '/x')).toBe('/x');
  });
});
