/**
 * Sends crashes in the visitor's browser to the server, which emails the
 * owner. Only on the live build, only for this site's own scripts, and at
 * most a few reports per page load.
 */
let sent = 0;

export function reportError(post, error, extra = {}) {
  if (!import.meta.env.PROD || sent >= 3) return;
  const message = String(error?.message || error || 'Unknown error').slice(0, 1000);
  if (/ResizeObserver loop|Script error\.?$|Load failed|Failed to fetch|NetworkError|Loading chunk|dynamically imported module/i.test(message)) return;
  sent += 1;
  post({
    message,
    url: window.location.pathname.slice(0, 500),
    source: extra.source ? String(extra.source).slice(0, 500) : null,
    line: Number.isInteger(extra.line) ? extra.line : null,
    stack: error?.stack ? String(error.stack).slice(0, 4000) : null,
  }).catch(() => {});
}

export function listenForErrors(post) {
  window.addEventListener('error', (event) => {
    // Errors from browser extensions or other sites are not ours to fix.
    if (event.filename && !event.filename.startsWith(window.location.origin)) return;
    reportError(post, event.error || event.message, { source: event.filename, line: event.lineno });
  });
  window.addEventListener('unhandledrejection', (event) => {
    if (event.reason && typeof event.reason === 'object' && 'response' in event.reason) return; // a failed API call, already shown to the user
    reportError(post, event.reason);
  });
}
