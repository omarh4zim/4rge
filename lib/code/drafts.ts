/**
 * Local draft recovery (doc 13 §3: "a refresh doesn't lose it"). Browser
 * storage can be missing or throw (private mode, blocked storage), so every
 * access is guarded and failure just means "no draft".
 */
const PREFIX = '4rge:draft:';

export function readDraft(key: string): string | null {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function writeDraft(key: string, code: string) {
  try {
    window.localStorage.setItem(PREFIX + key, code);
  } catch {
    // Storage full or blocked: drafts are a convenience, never required.
  }
}

export function clearDraft(key: string) {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // ignore
  }
}
