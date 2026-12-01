import { useCallback, useEffect, useRef } from 'react';

const NEAR_BOTTOM_PX = 120;

/**
 * Keep a scroll container pinned to the newest message while content streams
 * in — but only if the recruiter is already near the bottom. Scrolling up to
 * re-read something must not be yanked back down by every token.
 */
export function useStickToBottom(dependency, { enabled = true } = {}) {
  const ref = useRef(null);
  const pinned = useRef(true);

  const onScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
  }, []);

  const scrollToBottom = useCallback((behavior = 'smooth') => {
    const el = ref.current;
    if (!el) return;
    pinned.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  useEffect(() => {
    if (enabled && pinned.current) {
      const el = ref.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [dependency, enabled]);

  return { ref, onScroll, scrollToBottom };
}
