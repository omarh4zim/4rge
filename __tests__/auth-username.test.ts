import { describe, it, expect } from 'vitest';
import {
  usernameProblem,
  usernameFromSource,
  usernameSuggestions,
} from '../lib/auth/username';

describe('usernameProblem', () => {
  it('accepts valid names', () => {
    for (const ok of ['jane', 'j_doe', 'abc', 'a1234567890123456789'])
      expect(usernameProblem(ok)).toBeNull();
  });
  it('explains each rule', () => {
    expect(usernameProblem('ab')).toMatch(/3/);
    expect(usernameProblem('a'.repeat(21))).toMatch(/20/);
    expect(usernameProblem('1abc')).toMatch(/letter/);
    expect(usernameProblem('_abc')).toMatch(/letter/);
    expect(usernameProblem('Jane')).toMatch(/letter/);
    expect(usernameProblem('jane-doe')).toMatch(/lowercase/);
    expect(usernameProblem('admin')).toMatch(/reserved/);
    expect(usernameProblem('teach')).toMatch(/reserved/);
  });
});

describe('usernameFromSource', () => {
  it('cleans OAuth handles and email local parts', () => {
    expect(usernameFromSource('Jane.Doe-99')).toBe('jane_doe_99');
    expect(usernameFromSource('your-address@gmail.com')).toBe('your_address');
    expect(usernameFromSource('José')).toBe('jose');
    expect(usernameFromSource('42_answer')).toBe('answer');
  });
  it('always produces something valid or null', () => {
    for (const src of [
      'a',
      'x@y.z',
      'admin',
      '___',
      '99',
      'A'.repeat(40),
      null,
    ]) {
      const u = usernameFromSource(src);
      if (u !== null) expect(usernameProblem(u)).toBeNull();
    }
    expect(usernameFromSource('___')).toBeNull();
  });
});

describe('usernameSuggestions', () => {
  it('returns distinct valid names', () => {
    const s = usernameSuggestions('jane', 3);
    expect(s).toHaveLength(3);
    expect(new Set(s).size).toBe(3);
    for (const u of s) expect(usernameProblem(u)).toBeNull();
  });
});
