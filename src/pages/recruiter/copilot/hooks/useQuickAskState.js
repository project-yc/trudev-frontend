import { useCallback, useState } from 'react';

const KEY = 'trudev.copilot.quickAsk';

function read() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

function write(value) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    /* private mode / storage full — the drawer just won't persist */
  }
}

/**
 * Whether the ⌘K drawer is open and which conversation it holds.
 *
 * Every recruiter route mounts its own RecruiterLayout, so plain component
 * state would reset on each navigation — the recruiter opens ⌘K on an
 * assessment, clicks through to Candidates, and the chat would vanish. Session
 * storage keeps both across route changes, and drops them when the tab closes.
 */
export function useQuickAskState() {
  const [state, setState] = useState(read);
  const update = useCallback((changes) => {
    setState((current) => {
      const next = { ...current, ...changes };
      write(next);
      return next;
    });
  }, []);
  return {
    open: Boolean(state.open),
    conversationId: state.conversationId || null,
    setOpen: (open) => update({ open }),
    setConversationId: (conversationId) => update({ conversationId }),
    reset: () => update({ conversationId: null }),
  };
}
