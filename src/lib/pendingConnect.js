// An AI-assistant connection waiting for the recruiter to sign in.
//
// /connect/authorize needs a dashboard session. When there is none (or it
// expired and the session layer sent the user to /login), the signed request
// is parked here so the login page can bring the user back to finish. It is
// per-tab (sessionStorage) and expires with the backend's 15-minute request.
const KEY = 'trudev_pending_connect';
const TTL_MS = 15 * 60 * 1000;
export const CONNECT_PATH = '/connect/authorize';

// The hand-back to the AI assistant is a full navigation (often to another
// site or an app's custom scheme). An object so tests can observe it.
export const browser = { assign: (url) => window.location.assign(url) };

function read() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (parsed?.request && Date.now() - parsed.savedAt < TTL_MS) return parsed;
  } catch {
    // Storage blocked or corrupt — behave as if nothing is pending.
  }
  return null;
}

export function savePendingConnect(request) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ request, savedAt: Date.now() }));
  } catch {
    // Without storage the user can still restart the connection from the app.
  }
}

export function hasPendingConnect() {
  return read() !== null;
}

export function clearPendingConnect() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // nothing to clear
  }
}

/** Where to send the user after login, or null when nothing is pending. */
export function pendingConnectPath() {
  const pending = read();
  if (!pending) return null;
  return `${CONNECT_PATH}?${new URLSearchParams({ request: pending.request })}`;
}
