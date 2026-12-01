import { describe, expect, it } from 'vitest';
import { chatReducer, findToolPart, initialChatState, latestSuggestions } from '../lib/chatReducer';

const stream = (state, ...events) => events.reduce((acc, event) => chatReducer(acc, { type: 'stream', event }), state);
const sending = () => chatReducer(initialChatState, { type: 'send', key: 1, parts: [{ type: 'text', text: 'Hi' }] });

describe('chatReducer', () => {
  it('appends the prompt and a live reply, then streams text into it', () => {
    let state = sending();
    expect(state.status).toBe('streaming');
    expect(state.messages.map((m) => m.role)).toEqual(['user', 'assistant']);
    state = stream(state, { type: 'text', delta: 'Hel' }, { type: 'text', delta: 'lo' });
    expect(state.messages[1].parts).toEqual([{ type: 'text', text: 'Hello', streaming: true }]);
  });

  it('keeps thinking, tools and text as separate parts in order', () => {
    const state = stream(
      sending(),
      { type: 'thinking', delta: 'Plan' },
      { type: 'tool_start', tool: { id: 't1', name: 'list_assessments', label: 'Looking up' } },
      { type: 'tool_result', result: { tool_use_id: 't1', is_error: false, summary: 'Found 2', card: { type: 'assessment_list', total: 2 } } },
      { type: 'text', delta: 'Two.' },
      { type: 'done' },
    );
    const parts = state.messages[1].parts;
    expect(parts.map((p) => p.type)).toEqual(['thinking', 'tool', 'text']);
    expect(parts[1]).toMatchObject({ running: false, result: { summary: 'Found 2' } });
    expect(parts.every((p) => !p.streaming)).toBe(true);
    expect(state.status).toBe('idle');
    expect(state.messages[1].live).toBe(false);
    // Read results stay in the chat; they never open the panel by themselves.
    expect(state.focus).toBeNull();
    expect(state.panelOpen).toBe(false);
    expect(findToolPart(state.messages, 't1').result.summary).toBe('Found 2');
  });

  it('records proposed actions and focuses them', () => {
    const action = { id: 'a1', status: 'proposed', title: 'Send 3 invites' };
    const state = stream(
      sending(),
      { type: 'tool_start', tool: { id: 't9', name: 'invite_candidates', label: 'Preparing' } },
      { type: 'tool_result', result: { tool_use_id: 't9', card: { type: 'action', action_id: 'a1' } }, action },
    );
    expect(state.actions.a1).toEqual(action);
    expect(state.focus).toEqual({ type: 'action', id: 'a1' });
    expect(state.panelOpen).toBe(true);
    const decided = chatReducer(state, { type: 'action', action: { ...action, status: 'executed' } });
    expect(decided.actions.a1.status).toBe('executed');
  });

  it('a refused request removes the placeholder and keeps the error', () => {
    const state = chatReducer(sending(), { type: 'failed', message: 'Rate limited' });
    expect(state.messages.map((m) => m.role)).toEqual(['user']);
    expect(state.error).toBe('Rate limited');
    expect(state.status).toBe('idle');
  });

  it('stream errors land on the live message', () => {
    const state = stream(sending(), { type: 'error', message: 'Busy' }, { type: 'done' });
    expect(state.messages[1].parts).toEqual([{ type: 'error', text: 'Busy' }]);
  });

  it('hydrates from the timeline endpoint', () => {
    const timeline = { conversation: { id: 'c1' }, messages: [{ id: 'm1', role: 'user', parts: [] }], actions: { a: {} } };
    const state = chatReducer(initialChatState, { type: 'hydrate', timeline });
    expect(state.conversation.id).toBe('c1');
    expect(state.messages).toHaveLength(1);
  });
});

describe('latestSuggestions', () => {
  it('reads stored suggestion parts, or the raw tag of a streamed reply', () => {
    expect(latestSuggestions([{ role: 'assistant', parts: [{ type: 'suggestions', items: ['A'] }] }])).toEqual(['A']);
    expect(
      latestSuggestions([{ role: 'assistant', parts: [{ type: 'text', text: 'x <suggestions>B | C</suggestions>' }] }]),
    ).toEqual(['B', 'C']);
  });

  it('shows nothing while the reply is live or when the user spoke last', () => {
    expect(latestSuggestions([{ role: 'assistant', live: true, parts: [{ type: 'suggestions', items: ['A'] }] }])).toEqual([]);
    expect(latestSuggestions([{ role: 'user', parts: [] }])).toEqual([]);
  });
});

describe('contextual panel', () => {
  it('does not open for a read result', () => {
    const state = stream(
      sending(),
      { type: 'tool_start', tool: { id: 'e1', name: 'search_question_library', label: 'Searching' } },
      { type: 'tool_result', result: { tool_use_id: 'e1', card: { type: 'library_results', total: 0, items: [] } } },
    );
    expect(state.focus).toBeNull();
    expect(state.panelOpen).toBe(false);
  });

  it('opens on a pending approval when a conversation is reopened', () => {
    const timeline = {
      conversation: { id: 'c1' },
      messages: [],
      actions: {
        old: { id: 'old', status: 'executed', created_at: '2026-11-01T00:00:00Z' },
        a2: { id: 'a2', status: 'proposed', created_at: '2026-11-02T00:00:00Z' },
      },
    };
    const state = chatReducer(initialChatState, { type: 'hydrate', timeline });
    expect(state.focus).toEqual({ type: 'action', id: 'a2' });
    expect(state.panelOpen).toBe(true);
    const quiet = chatReducer(initialChatState, { type: 'hydrate', timeline: { ...timeline, actions: { old: timeline.actions.old } } });
    expect(quiet.panelOpen).toBe(false);
  });

  it('closing keeps what was open; the session view clears focus', () => {
    let state = chatReducer(initialChatState, { type: 'focus', focus: { type: 'tool', id: 't1' } });
    expect(state.panelOpen).toBe(true);
    state = chatReducer(state, { type: 'closePanel' });
    expect(state).toMatchObject({ panelOpen: false, focus: { type: 'tool', id: 't1' } });
    state = chatReducer(state, { type: 'openPanel' });
    expect(state).toMatchObject({ panelOpen: true, focus: { type: 'tool', id: 't1' } });
    state = chatReducer(state, { type: 'showSession' });
    expect(state).toMatchObject({ panelOpen: true, focus: null });
  });
});
