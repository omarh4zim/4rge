/**
 * Validates a post-auth `next` redirect target. Only same-origin relative
 * paths are allowed, so `?next=` can't be used as an open redirect.
 */
export function safeNext(
  next: string | null | undefined,
  fallback = '/dashboard'
): string {
  if (!next) return fallback;
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\'))
    return fallback;
  // Control characters (e.g. a tab in "/\t/evil.com") are stripped by browsers.
  if (/[\u0000-\u001f\u007f]/.test(next)) return fallback;
  return next;
}
