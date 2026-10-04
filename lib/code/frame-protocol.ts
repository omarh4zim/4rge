/**
 * Parent side of the run-frame protocol (doc 13 §2, ADR-003 §4).
 * The frame is sandboxed without allow-same-origin, so its messages arrive with
 * event.origin === 'null'; the source window is what ties a message to our iframe.
 */

export type FrameMessage =
  | { sender: 'frame'; type: 'ready' | 'started' | 'reloaded' }
  | { sender: 'frame'; type: 'stdout' | 'stderr' | 'jserr'; message: string };

export type FrameCommand =
  | { command: 'execute'; js: string; isFlutter: boolean }
  | { command: 'executeReload'; js: string };

/** Accept only messages from our own iframe's window, which must have an opaque origin. */
export function readFrameMessage(
  event: Pick<MessageEvent, 'source' | 'origin' | 'data'>,
  frameWindow: Window | null | undefined
): FrameMessage | null {
  if (!frameWindow || event.source !== frameWindow) return null;
  if (event.origin !== 'null') return null;
  const d = event.data as Record<string, unknown> | null;
  if (!d || d.sender !== 'frame' || typeof d.type !== 'string') return null;
  switch (d.type) {
    case 'ready':
    case 'started':
    case 'reloaded':
      return { sender: 'frame', type: d.type };
    case 'stdout':
    case 'stderr':
    case 'jserr':
      return {
        sender: 'frame',
        type: d.type,
        message: String(d.message ?? ''),
      };
    default:
      return null;
  }
}

/** The frame URL, telling the frame which (allowlisted) app origin embeds it. */
export function frameSrc(frameOrigin: string, appOrigin: string): string {
  return `${frameOrigin.replace(/\/$/, '')}/frame.html?parent=${encodeURIComponent(appOrigin)}`;
}

export function sendToFrame(frameWindow: Window, cmd: FrameCommand) {
  // The target origin must be '*': a sandboxed frame's origin is opaque and can't be named.
  // The payload is the user's own compiled code, so nothing secret is sent.
  frameWindow.postMessage(cmd, '*');
}
