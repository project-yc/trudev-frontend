/**
 * Chat state for the copilot page — a pure reducer, so the streaming logic is
 * testable without a browser.
 *
 * Messages use the same shape the backend's timeline endpoint returns
 * (`{ id, role, parts }`), so a hydrated conversation and a live-streamed one
 * render through the same components. While a turn streams, the last message
 * is the live assistant message (`live: true`) and events append to it.
 */

import { splitSuggestions } from './suggestions';

export const initialChatState = {
  conversation: null,
  messages: [],
  actions: {},
  status: 'idle', // idle | loading | streaming | error
  error: null,
  focus: null, // { type: 'tool' | 'action' | 'upload', id } | null
  // The side panel is contextual: it opens itself only for something that
  // needs a decision (a new approval card), or when the recruiter opens a
  // result, file or the session view. Closing it keeps `focus`, so reopening
  // returns to where they were.
  panelOpen: false,
};

const PANEL_CARD_TYPES = new Set([
  'library_results',
  'template_list',
  'template_detail',
  'assessment_list',
  'assessment_detail',
  'candidate_list',
  'roster',
  'document',
  'overview',
]);

/** Can this tool result be opened in the workspace panel? */
export const isPanelCard = (card) => Boolean(card && PANEL_CARD_TYPES.has(card.type));

/** The newest approval still waiting on the recruiter, if any. */
export function latestPendingAction(actions) {
  return Object.values(actions || {})
    .filter((action) => action.status === 'proposed')
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
}

function updateLive(state, update) {
  const index = state.messages.length - 1;
  const live = state.messages[index];
  if (!live || !live.live) return state;
  const messages = state.messages.slice();
  messages[index] = { ...live, parts: update(live.parts) };
  return { ...state, messages };
}

function appendDelta(parts, type, delta) {
  const last = parts[parts.length - 1];
  if (last && last.type === type && last.streaming) {
    return [...parts.slice(0, -1), { ...last, text: last.text + delta }];
  }
  const closed = parts.map((part) => (part.streaming ? { ...part, streaming: false } : part));
  return [...closed, { type, text: delta, streaming: true }];
}

function closeStreaming(parts) {
  return parts.map((part) => (part.streaming ? { ...part, streaming: false } : part));
}

function applyStreamEvent(state, event) {
  switch (event.type) {
    case 'conversation':
      return { ...state, conversation: event.conversation };
    case 'thinking':
      return updateLive(state, (parts) => appendDelta(parts, 'thinking', event.delta));
    case 'text':
      return updateLive(state, (parts) => appendDelta(parts, 'text', event.delta));
    case 'tool_start':
      return updateLive(state, (parts) => [
        ...closeStreaming(parts),
        { type: 'tool', ...event.tool, running: true },
      ]);
    case 'tool_result': {
      const { result, action } = event;
      let next = updateLive(state, (parts) =>
        parts.map((part) =>
          part.type === 'tool' && part.id === result.tool_use_id
            ? { ...part, running: false, result }
            : part,
        ),
      );
      if (action) {
        // A proposal needs a decision, so it is the one thing that opens the
        // panel by itself. Read results stay one click away in the chat.
        next = {
          ...next,
          actions: { ...next.actions, [action.id]: action },
          focus: { type: 'action', id: action.id },
          panelOpen: true,
        };
      }
      return next;
    }
    case 'notice':
      return updateLive(state, (parts) => [...closeStreaming(parts), { type: 'notice', text: event.message }]);
    case 'error':
      return updateLive(
        { ...state, error: event.message },
        (parts) => [...closeStreaming(parts), { type: 'error', text: event.message }],
      );
    case 'done': {
      const messages = state.messages.map((message) =>
        message.live ? { ...message, live: false, parts: closeStreaming(message.parts) } : message,
      );
      return { ...state, messages, status: 'idle', conversation: event.conversation || state.conversation };
    }
    default:
      return state;
  }
}

export function chatReducer(state, action) {
  switch (action.type) {
    case 'reset':
      return { ...initialChatState };
    case 'loading':
      return { ...initialChatState, status: 'loading' };
    case 'hydrate': {
      const pending = latestPendingAction(action.timeline.actions);
      return {
        ...initialChatState,
        conversation: action.timeline.conversation,
        messages: action.timeline.messages,
        actions: action.timeline.actions || {},
        // Reopening a conversation with an undecided approval goes straight to it.
        focus: pending ? { type: 'action', id: pending.id } : null,
        panelOpen: Boolean(pending),
      };
    }
    case 'send': {
      const now = new Date().toISOString();
      return {
        ...state,
        status: 'streaming',
        error: null,
        messages: [
          ...state.messages,
          { id: `local-${action.key}`, role: 'user', created_at: now, parts: action.parts },
          { id: `live-${action.key}`, role: 'assistant', created_at: now, parts: [], live: true },
        ],
      };
    }
    case 'stream':
      return applyStreamEvent(state, action.event);
    case 'failed': {
      // The request itself was refused (no stream). Drop the live placeholder
      // and surface the reason on the recruiter's message.
      const messages = state.messages.filter((message) => !message.live);
      return { ...state, messages, status: 'idle', error: action.message };
    }
    case 'stopped':
      return applyStreamEvent(state, { type: 'done' });
    case 'action':
      return { ...state, actions: { ...state.actions, [action.action.id]: action.action } };
    case 'focus':
      return { ...state, focus: action.focus, panelOpen: true };
    case 'openPanel':
      return { ...state, panelOpen: true };
    case 'closePanel':
      return { ...state, panelOpen: false };
    case 'showSession':
      return { ...state, focus: null, panelOpen: true };
    case 'dismissError':
      return { ...state, error: null };
    default:
      return state;
  }
}

/** The latest suggestion chips, shown only under the final assistant message. */
export function latestSuggestions(messages) {
  const last = messages[messages.length - 1];
  if (!last || last.role !== 'assistant' || last.live) return [];
  const stored = last.parts.find((part) => part.type === 'suggestions');
  if (stored) return stored.items || [];
  // A reply streamed in this session still carries the raw tag in its text.
  const texts = last.parts.filter((part) => part.type === 'text');
  return texts.length ? splitSuggestions(texts[texts.length - 1].text).suggestions : [];
}

/** Find the tool part (with its result) a panel focus points at. */
export function findToolPart(messages, toolId) {
  for (let m = messages.length - 1; m >= 0; m -= 1) {
    const part = messages[m].parts.find((p) => p.type === 'tool' && p.id === toolId);
    if (part) return part;
  }
  return null;
}
