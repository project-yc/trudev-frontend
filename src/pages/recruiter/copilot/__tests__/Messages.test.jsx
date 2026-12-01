import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AssistantMessage, UserMessage } from '../components/Messages';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

const assistant = {
  id: 'm2',
  role: 'assistant',
  created_at: '2026-11-24T10:00:00Z',
  parts: [
    { type: 'thinking', text: 'Search first.' },
    { type: 'tool', id: 't1', name: 'search_question_library', label: 'Searching', result: { is_error: false, summary: 'Found 4 items', card: { type: 'library_results', items: [] } } },
    { type: 'tool', id: 't2', name: 'list_assessments', label: 'Looking up', result: { is_error: true, summary: 'Invalid input' } },
    { type: 'tool', id: 't3', name: 'publish_assessment', label: 'Checking', result: { card: { type: 'action', action_id: 'a1' } } },
    { type: 'text', text: 'Here is **the plan**.\n<suggestions>Do it | Not now</suggestions>' },
  ],
};
const actions = { a1: { id: 'a1', tool: 'publish_assessment', status: 'proposed', title: 'Publish “Backend”', preview: {} } };

describe('AssistantMessage', () => {
  it('renders reasoning, tool chips, the approval card and markdown — without the suggestions tag', () => {
    render(
      <MemoryRouter>
        <AssistantMessage message={assistant} actions={actions} focus={null} onFocus={vi.fn()} onApprove={vi.fn()} onReject={vi.fn()} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: /how i approached this/i })).toBeInTheDocument();
    expect(screen.getByText('Copilot')).toBeInTheDocument();
    expect(screen.getByText('Found 4 items')).toBeInTheDocument();
    expect(screen.getByText('Invalid input')).toBeInTheDocument();
    expect(screen.getByText('Publish “Backend”')).toBeInTheDocument();
    expect(screen.getByText('the plan').tagName).toBe('STRONG');
    expect(screen.queryByText(/suggestions/)).not.toBeInTheDocument();
  });

  it('opens panel-worthy results in the side panel, but not errored ones', async () => {
    const onFocus = vi.fn();
    render(
      <MemoryRouter>
        <AssistantMessage message={assistant} actions={actions} focus={null} onFocus={onFocus} onApprove={vi.fn()} onReject={vi.fn()} />
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole('button', { name: /found 4 items/i }));
    expect(onFocus).toHaveBeenCalledWith({ type: 'tool', id: 't1' });
    expect(screen.getByText('Invalid input')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /invalid input/i })).not.toBeInTheDocument();
  });

  it('shows a typing indicator while waiting on a live turn', () => {
    render(
      <MemoryRouter>
        <AssistantMessage message={{ id: 'live', role: 'assistant', live: true, parts: [] }} actions={{}} focus={null} onFocus={vi.fn()} onApprove={vi.fn()} onReject={vi.fn()} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('status', { name: /copilot is working/i })).toBeInTheDocument();
  });
});

describe('UserMessage', () => {
  it('shows the text and attachment summaries', () => {
    render(
      <UserMessage
        message={{
          id: 'm1',
          role: 'user',
          created_at: '2026-11-24T10:00:00Z',
          parts: [
            { type: 'text', text: 'Invite these' },
            { type: 'attachment', upload: { id: 'u1', kind: 'roster', filename: 'people.csv', summary: { valid: 12, invalid: 1, duplicate: 0 } } },
          ],
        }}
      />,
    );
    expect(screen.getByText('Invite these')).toBeInTheDocument();
    expect(screen.getByText('people.csv')).toBeInTheDocument();
    expect(screen.getByText('12 candidates · 1 invalid')).toBeInTheDocument();
  });
});
