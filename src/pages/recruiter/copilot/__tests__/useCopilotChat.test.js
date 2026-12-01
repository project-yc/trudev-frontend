import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useCopilotChat } from '../hooks/useCopilotChat';

let resolveLoad;
vi.mock('../../../../api/recruiter/copilot', () => ({
  getConversation: vi.fn(() => new Promise((resolve) => { resolveLoad = resolve; })),
  streamChat: vi.fn(),
  approveAction: vi.fn(),
  rejectAction: vi.fn(),
}));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

describe('useCopilotChat ready', () => {
  it('a new chat is ready at once', () => {
    const { result } = renderHook(() => useCopilotChat({ conversationId: null }));
    expect(result.current.ready).toBe(true);
  });

  it('a saved chat is not ready until it has loaded, even on the first render', async () => {
    const { result } = renderHook(() => useCopilotChat({ conversationId: 'c1' }));
    expect(result.current.ready).toBe(false);
    await act(async () => resolveLoad({ conversation: { id: 'c1' }, messages: [], actions: {} }));
    expect(result.current.ready).toBe(true);
  });
});
