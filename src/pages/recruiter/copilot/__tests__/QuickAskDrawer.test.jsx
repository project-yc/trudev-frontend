import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import QuickAsk from '../components/QuickAsk';

const chat = { messages: [], status: 'idle', ready: true, isStreaming: false, send: vi.fn(), stop: vi.fn(), conversation: null };

vi.mock('../hooks/useCopilotChat', () => ({ useCopilotChat: () => chat }));
vi.mock('../hooks/useAttachments', async (importOriginal) => ({
  ...(await importOriginal()),
  useAttachments: () => ({ items: [], ready: [], uploading: false, add: vi.fn(), remove: vi.fn(), clear: vi.fn() }),
}));
vi.mock('../hooks/useStickToBottom', () => ({
  useStickToBottom: () => ({ ref: { current: null }, onScroll: vi.fn(), scrollToBottom: vi.fn() }),
}));
vi.mock('../../../../hooks/useSpeechInput', () => ({
  useSpeechInput: () => ({ supported: false, micBlocked: false, listening: false, transcript: '', start: vi.fn(), stop: vi.fn(), resetTranscript: vi.fn() }),
}));

const pageContext = { kind: 'page', id: 'pipeline', label: 'Pipeline', suggestions: [] };

function renderDrawer(props) {
  const onPromptHandled = vi.fn();
  const view = render(
    <MemoryRouter>
      <QuickAsk pageContext={pageContext} onClose={vi.fn()} onNewChat={vi.fn()} onPromptHandled={onPromptHandled} {...props} />
    </MemoryRouter>,
  );
  const rerender = (next) =>
    view.rerender(
      <MemoryRouter>
        <QuickAsk pageContext={pageContext} onClose={vi.fn()} onNewChat={vi.fn()} onPromptHandled={onPromptHandled} {...next} />
      </MemoryRouter>,
    );
  return { onPromptHandled, rerender };
}

beforeEach(() => {
  Object.assign(chat, { status: 'idle', ready: true, isStreaming: false, send: vi.fn() });
});

describe('QuickAsk pending prompt', () => {
  it('sends a top-bar question exactly once', () => {
    const prompt = { id: 'p1', text: 'how do I publish?' };
    const { onPromptHandled, rerender } = renderDrawer({ pendingPrompt: prompt });
    expect(chat.send).toHaveBeenCalledTimes(1);
    expect(chat.send).toHaveBeenCalledWith({ text: 'how do I publish?' });
    expect(onPromptHandled).toHaveBeenCalledTimes(1);
    rerender({ pendingPrompt: prompt });
    expect(chat.send).toHaveBeenCalledTimes(1);
  });

  it('waits for a saved conversation to load before sending', () => {
    // First render of a saved conversation: status is still idle, but not loaded.
    chat.ready = false;
    const prompt = { id: 'p2', text: 'who scored highest?' };
    const { rerender } = renderDrawer({ pendingPrompt: prompt, conversationId: 'c1' });
    expect(chat.send).not.toHaveBeenCalled();
    chat.ready = true;
    rerender({ pendingPrompt: prompt, conversationId: 'c1' });
    expect(chat.send).toHaveBeenCalledWith({ text: 'who scored highest?' });
  });

  it('puts the question in the composer instead of interrupting a streaming reply', async () => {
    Object.assign(chat, { status: 'streaming', isStreaming: true });
    renderDrawer({ pendingPrompt: { id: 'p3', text: 'and the drafts?' } });
    expect(chat.send).not.toHaveBeenCalled();
    expect(await screen.findByDisplayValue('and the drafts?')).toBeInTheDocument();
  });
});
