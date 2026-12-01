import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'motion/react';
import { usePageContext } from '../../pages/recruiter/copilot/hooks/usePageContext';
import { useQuickAskState } from '../../pages/recruiter/copilot/hooks/useQuickAskState';
import { OPEN_COPILOT_EVENT } from './quickAsk';

// The drawer pulls in markdown, motion and the chat stack: load it on first ⌘K.
const QuickAsk = lazy(() => import('../../pages/recruiter/copilot/components/QuickAsk'));

const EASE = [0.16, 1, 0.3, 1];

/**
 * ⌘K / Ctrl+K on any recruiter page opens the copilot in a drawer that knows
 * which page it was opened from. On the full Copilot page the same keys just
 * focus its composer instead (handled there), so there is never a copilot
 * inside the copilot.
 *
 * The top bar opens it with a question (see `openQuickAsk`); that question is
 * held here until the lazy drawer mounts and sends it.
 */
export function CopilotLauncher() {
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const pageContext = usePageContext();
  const quick = useQuickAskState();
  const onCopilotPage = pathname.startsWith('/recruiter/copilot');
  const { open, setOpen } = quick;
  const [pendingPrompt, setPendingPrompt] = useState(null);
  const clearPendingPrompt = useCallback(() => setPendingPrompt(null), []);

  const toggle = useCallback(() => setOpen(!open), [open, setOpen]);

  useEffect(() => {
    if (onCopilotPage) return undefined;
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        toggle();
      } else if (event.key === 'Escape' && open && !document.querySelector('[data-radix-popper-content-wrapper]')) {
        setOpen(false);
      }
    };
    const onOpen = (event) => {
      const prompt = event.detail?.prompt;
      if (prompt) setPendingPrompt({ id: `${Date.now()}-${Math.random()}`, text: prompt });
      setOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_COPILOT_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_COPILOT_EVENT, onOpen);
    };
  }, [onCopilotPage, open, setOpen, toggle]);

  if (onCopilotPage) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <Motion.div
          key="quick-ask"
          role="dialog"
          aria-label="Copilot"
          className="fixed inset-x-3 bottom-3 top-3 z-50 sm:left-auto sm:right-4 sm:top-4 sm:bottom-4 sm:w-[460px]"
          initial={reduceMotion ? false : { opacity: 0, x: 28, scale: 0.985 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0, x: 20, scale: 0.985 }}
          transition={{ duration: 0.3, ease: EASE }}
        >
          <Suspense fallback={<div className="h-full rounded-[18px] border border-border-subtle bg-surface" />}>
            <QuickAsk
              pageContext={pageContext}
              conversationId={quick.conversationId}
              onConversationCreated={quick.setConversationId}
              onNewChat={quick.reset}
              onClose={() => setOpen(false)}
              pendingPrompt={pendingPrompt}
              onPromptHandled={clearPendingPrompt}
            />
          </Suspense>
        </Motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
