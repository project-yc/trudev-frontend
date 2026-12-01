// Shared by the top bar and the ⌘K launcher. Kept out of CopilotLauncher.jsx
// so that file only exports components (Vite fast refresh requires it).

export const OPEN_COPILOT_EVENT = 'trudev:open-copilot';

/**
 * Open the ⌘K drawer from anywhere. With `prompt`, the drawer sends it as the
 * recruiter's next message, with the page they asked from attached.
 */
export function openQuickAsk({ prompt } = {}) {
  const text = typeof prompt === 'string' ? prompt.trim() : '';
  window.dispatchEvent(new CustomEvent(OPEN_COPILOT_EVENT, { detail: text ? { prompt: text } : {} }));
}

export const isMac = () =>
  typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

export const shortcutLabel = () => (isMac() ? '⌘K' : 'Ctrl K');
