import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CopilotBar } from '../../../../components/recruiter/CopilotBar';
import { OPEN_COPILOT_EVENT } from '../../../../components/recruiter/quickAsk';

vi.mock('../../../../hooks/useSpeechInput', () => ({
  useSpeechInput: () => ({ supported: false, micBlocked: false, listening: false, transcript: '', start: vi.fn(), stop: vi.fn(), resetTranscript: vi.fn() }),
}));

function renderAt(path) {
  const opened = [];
  const listener = (event) => opened.push(event.detail);
  window.addEventListener(OPEN_COPILOT_EVENT, listener);
  render(
    <MemoryRouter initialEntries={[path]}>
      <CopilotBar />
    </MemoryRouter>,
  );
  return { opened, cleanup: () => window.removeEventListener(OPEN_COPILOT_EVENT, listener) };
}

let cleanup;
afterEach(() => cleanup?.());

describe('CopilotBar', () => {
  it('sends the question to the Copilot drawer on Enter and clears itself', async () => {
    const view = renderAt('/recruiter/pipeline');
    cleanup = view.cleanup;
    const input = screen.getByRole('textbox', { name: 'Ask Copilot' });
    await userEvent.type(input, 'how do I add a coding task?{Enter}');
    expect(view.opened).toEqual([{ prompt: 'how do I add a coding task?' }]);
    expect(input).toHaveValue('');
  });

  it('says what it can see on a detail page', () => {
    cleanup = renderAt('/recruiter/assessments/a1').cleanup;
    expect(screen.getByRole('textbox', { name: 'Ask Copilot' })).toHaveAttribute('placeholder', 'Ask Copilot about this assessment…');
  });

  it('shows the shortcut at rest, and it opens an empty drawer', async () => {
    const view = renderAt('/recruiter/dashboard');
    cleanup = view.cleanup;
    await userEvent.click(screen.getByRole('button', { name: /open copilot/i }));
    expect(view.opened).toEqual([{}]);
  });

  it('a blank Enter opens the drawer without sending anything', async () => {
    const view = renderAt('/recruiter/dashboard');
    cleanup = view.cleanup;
    await userEvent.type(screen.getByRole('textbox', { name: 'Ask Copilot' }), '   {Enter}');
    expect(view.opened).toEqual([{}]);
  });
});
