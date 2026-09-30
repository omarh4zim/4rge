import { describe, it, expect } from 'vitest';
import { passwordProblem } from '../lib/auth/password';

describe('passwordProblem', () => {
  it('rejects short passwords', async () => {
    expect(await passwordProblem('short1!')).toMatch(/10 characters/);
  });
  it('rejects common passwords even when long enough', async () => {
    expect(await passwordProblem('password123')).toMatch(/guess/);
    expect(await passwordProblem('qwertyuiop')).toMatch(/guess/);
  });
  it('rejects passwords built from the user inputs', async () => {
    expect(await passwordProblem('janedoe2026', ['janedoe'])).toMatch(/guess/);
  });
  it('accepts a strong passphrase', async () => {
    expect(await passwordProblem('violet-kettle-orbit-47')).toBeNull();
  });
});
