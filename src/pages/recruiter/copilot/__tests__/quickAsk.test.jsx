import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { CopilotLauncher } from '../../../../components/recruiter/CopilotLauncher';
import { openQuickAsk } from '../../../../components/recruiter/quickAsk';
import { pageContextFor } from '../hooks/usePageContext';
import { useQuickAskState } from '../hooks/useQuickAskState';

// The drawer itself is lazy and heavy; the launcher is what's under test here.
vi.mock('../components/QuickAsk', () => ({
  default: ({ pageContext, pendingPrompt }) => (
    <div data-testid="quick-ask">
      {pageContext?.label || 'no context'}
      {pendingPrompt && <span data-testid="pending">{pendingPrompt.text}</span>}
    </div>
  ),
}));

afterEach(() => sessionStorage.clear());

describe('pageContextFor', () => {
  it('maps detail routes to an id the server can resolve', () => {
    expect(pageContextFor('/recruiter/assessments/abc')).toMatchObject({ kind: 'assessment', id: 'abc', label: 'This assessment' });
    expect(pageContextFor('/recruiter/assessments/abc/edit')).toMatchObject({ kind: 'assessment', id: 'abc' });
    expect(pageContextFor('/recruiter/reports/inst-1')).toMatchObject({ kind: 'candidate', id: 'inst-1' });
  });

  it('maps list pages, and creating a new assessment is not "this assessment"', () => {
    expect(pageContextFor('/recruiter/pipeline')).toMatchObject({ kind: 'page', id: 'pipeline', label: 'Pipeline' });
    expect(pageContextFor('/recruiter/assessments/new')).toMatchObject({ kind: 'page', id: 'assessments' });
    expect(pageContextFor('/recruiter/somewhere-else')).toBeNull();
  });
});

describe('useQuickAskState', () => {
  it('survives a remount (each recruiter route mounts its own layout)', () => {
    const first = renderHook(() => useQuickAskState());
    act(() => {
      first.result.current.setOpen(true);
      first.result.current.setConversationId('c-1');
    });
    first.unmount();
    const second = renderHook(() => useQuickAskState());
    expect(second.result.current).toMatchObject({ open: true, conversationId: 'c-1' });
    act(() => second.result.current.reset());
    expect(second.result.current.conversationId).toBeNull();
  });
});

describe('CopilotLauncher', () => {
  const renderAt = (path) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <CopilotLauncher />
      </MemoryRouter>,
    );
  const press = (init) => act(() => window.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init })));

  it('⌘K / Ctrl+K toggles the drawer with the page context; Esc closes it', async () => {
    renderAt('/recruiter/assessments/a1');
    expect(screen.queryByTestId('quick-ask')).not.toBeInTheDocument();
    press({ key: 'k', metaKey: true });
    expect(await screen.findByTestId('quick-ask')).toHaveTextContent('This assessment');
    press({ key: 'Escape' });
    await vi.waitFor(() => expect(screen.queryByTestId('quick-ask')).not.toBeInTheDocument());
    press({ key: 'K', ctrlKey: true });
    expect(await screen.findByTestId('quick-ask')).toBeInTheDocument();
  });

  it('opens from the top bar event', async () => {
    renderAt('/recruiter/dashboard');
    act(() => openQuickAsk());
    expect(await screen.findByTestId('quick-ask')).toHaveTextContent('Dashboard');
    expect(screen.queryByTestId('pending')).not.toBeInTheDocument();
  });

  it('hands a top-bar question to the drawer to send', async () => {
    renderAt('/recruiter/pipeline');
    act(() => openQuickAsk({ prompt: '  how do I add a coding task?  ' }));
    expect(await screen.findByTestId('pending')).toHaveTextContent('how do I add a coding task?');
  });

  it('stays out of the way on the full Copilot page', () => {
    renderAt('/recruiter/copilot');
    press({ key: 'k', metaKey: true });
    expect(screen.queryByTestId('quick-ask')).not.toBeInTheDocument();
  });
});
