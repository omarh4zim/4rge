/** Shared join/enroll error copy (doc 11): plain words, never a raw DB error. */

export const JOIN_NONE =
  "That code doesn't match an open class. Check it with your teacher.";
export const JOIN_LIMITED =
  'Too many wrong codes. Wait an hour, or ask your teacher to check the code.';

export function joinError(error: { code?: string; message: string }): string {
  if (error.code === 'RL429') return JOIN_LIMITED;
  if (error.code === '42501' && /removed/.test(error.message)) {
    return 'Your teacher removed you from this class. Ask them to add you back.';
  }
  return "We couldn't add you to that course. Try again in a moment.";
}

/** Class codes: 6–8 letters/digits (legacy codes are 6, new ones 8). */
export function normalizeJoinCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}
