// 4RGE run frame: which messages the frame accepts (doc 13 §2, ADR-003 §4).
// Kept separate from frame.js so it can be unit-tested (__tests__/frame-guard.test.ts).
(function (root) {
  /**
   * A message is accepted only when:
   *  - this document runs with an opaque origin (sandbox without allow-same-origin),
   *  - it comes from our direct parent window, and
   *  - the parent's origin is on the build-time allowlist (the app origins).
   */
  function isAllowedMessage(event, frameWindow, allowedOrigins) {
    if (!event || !frameWindow) return false;
    if (frameWindow.origin !== 'null') return false;
    if (event.source !== frameWindow.parent) return false;
    if (typeof event.origin !== 'string') return false;
    return allowedOrigins.indexOf(event.origin) !== -1;
  }

  /** The ?parent=<origin> the app put in our URL, if it is on the allowlist; else null. */
  function pickParentOrigin(search, allowedOrigins) {
    var match = /[?&]parent=([^&]*)/.exec(search || '');
    if (!match) return null;
    var origin;
    try {
      origin = decodeURIComponent(match[1]);
    } catch {
      return null;
    }
    return allowedOrigins.indexOf(origin) !== -1 ? origin : null;
  }

  var api = {
    isAllowedMessage: isAllowedMessage,
    pickParentOrigin: pickParentOrigin,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.frameGuard = api;
})(typeof self !== 'undefined' ? self : this);
