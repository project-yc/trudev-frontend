import { useCallback, useEffect, useReducer, useRef } from 'react';
import { toast } from 'sonner';
import {
  approveAction,
  getConversation,
  rejectAction,
  streamChat,
} from '../../../../api/recruiter/copilot';
import { chatReducer, initialChatState } from '../lib/chatReducer';

let sendCounter = 0;

/**
 * One copilot conversation: hydrate it, stream new turns into it, and decide
 * on the actions it proposes.
 *
 * `onConversationCreated(id)` fires once when a brand-new conversation gets
 * its id from the first streamed event, so the page can put it in the URL
 * without the resulting navigation re-hydrating (and wiping) the live turn.
 */
export function useCopilotChat({ conversationId, onConversationCreated, pageContext }) {
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const abortRef = useRef(null);
  const createdHereRef = useRef(null);

  useEffect(() => {
    if (!conversationId) {
      if (!abortRef.current) dispatch({ type: 'reset' });
      return undefined;
    }
    if (createdHereRef.current === conversationId) return undefined;
    let cancelled = false;
    dispatch({ type: 'loading' });
    getConversation(conversationId)
      .then((timeline) => {
        if (!cancelled) dispatch({ type: 'hydrate', timeline });
      })
      .catch((error) => {
        if (!cancelled) {
          toast.error(error.message || 'Could not open that conversation.');
          dispatch({ type: 'reset' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const send = useCallback(
    async ({ text, attachments = [] }) => {
      const message = (text || '').trim();
      if ((!message && !attachments.length) || abortRef.current) return false;

      sendCounter += 1;
      const parts = [
        ...(pageContext ? [{ type: 'context', label: pageContext.label }] : []),
        ...(message ? [{ type: 'text', text: message }] : []),
        ...attachments.map((upload) => ({ type: 'attachment', upload })),
      ];
      dispatch({ type: 'send', key: sendCounter, parts });

      const controller = new AbortController();
      abortRef.current = controller;
      let announced = Boolean(conversationId);
      try {
        await streamChat({
          conversationId,
          message,
          uploadIds: attachments.map((upload) => upload.id),
          pageContext: pageContext ? { kind: pageContext.kind, id: pageContext.id } : undefined,
          signal: controller.signal,
          onEvent: (event) => {
            dispatch({ type: 'stream', event });
            if (event.type === 'conversation' && !announced) {
              announced = true;
              createdHereRef.current = event.conversation.id;
              onConversationCreated?.(event.conversation.id);
            }
          },
        });
        dispatch({ type: 'stream', event: { type: 'done' } });
      } catch (error) {
        if (error.name === 'AbortError') {
          dispatch({ type: 'stopped' });
        } else {
          dispatch({ type: 'failed', message: error.message });
          toast.error(error.message);
        }
      } finally {
        abortRef.current = null;
      }
      return true;
    },
    [conversationId, onConversationCreated, pageContext],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const decide = useCallback(async (actionId, approve) => {
    try {
      const action = await (approve ? approveAction(actionId) : rejectAction(actionId));
      dispatch({ type: 'action', action });
      return action;
    } catch (error) {
      toast.error(error.message || 'That action could not be completed.');
      return null;
    }
  }, []);

  const setFocus = useCallback((target) => dispatch({ type: 'focus', focus: target }), []);
  const openPanel = useCallback(() => dispatch({ type: 'openPanel' }), []);
  const closePanel = useCallback(() => dispatch({ type: 'closePanel' }), []);
  const showSession = useCallback(() => dispatch({ type: 'showSession' }), []);

  return {
    ...state,
    isStreaming: state.status === 'streaming',
    // Safe to send: nothing to load, or the saved conversation has loaded (a
    // send before that would be wiped by the hydrate that lands after it).
    ready: !conversationId || state.conversation?.id === conversationId,
    send,
    stop,
    approve: (id) => decide(id, true),
    reject: (id) => decide(id, false),
    setFocus,
    openPanel,
    closePanel,
    showSession,
  };
}
