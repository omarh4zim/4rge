import { MAILPIT_URL } from './env';

type Summary = { ID: string; Subject: string; Created: string };

async function search(email: string): Promise<Summary[]> {
  const q = encodeURIComponent(`to:"${email}"`);
  const res = await fetch(`${MAILPIT_URL}/api/v1/search?query=${q}&limit=50`);
  return ((await res.json()) as { messages: Summary[] }).messages;
}

/** Polls the local mail catcher for the newest 6-digit code sent to `email` after `since`. */
export async function latestCode(
  email: string,
  since: Date,
  timeoutMs = 20_000
): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const fresh = (await search(email))
      .filter((m) => new Date(m.Created).getTime() >= since.getTime() - 1000)
      .sort((a, b) => +new Date(b.Created) - +new Date(a.Created));
    for (const m of fresh) {
      const code = m.Subject.match(/\b(\d{6})\b/)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`no code email for ${email} within ${timeoutMs} ms`);
}

export async function countMessagesTo(email: string): Promise<number> {
  return (await search(email)).length;
}
