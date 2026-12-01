import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ActionCard } from '../components/ActionCard';
import { actionFacts } from '../lib/actionSummary';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

const proposed = {
  id: 'a1',
  tool: 'invite_candidates',
  status: 'proposed',
  title: 'Send 2 invites for “Backend screen”',
  summary: '2 candidates will get an email',
  preview: {
    type: 'invite',
    assessment: { name: 'Backend screen' },
    recipients: [{ email: 'a@x.io' }, { email: 'b@x.io' }],
    skipped: [{ email: 'c@x.io', reason: 'already has an open invite' }],
    publish_first: true,
  },
  result: {},
};

const renderCard = (props) => render(<MemoryRouter><ActionCard onApprove={vi.fn()} onReject={vi.fn()} onFocus={vi.fn()} {...props} /></MemoryRouter>);

describe('ActionCard', () => {
  it('shows what will happen and asks for approval', () => {
    renderCard({ action: proposed });
    expect(screen.getByText('Send 2 invites for “Backend screen”')).toBeInTheDocument();
    expect(screen.getByText('Needs your approval')).toBeInTheDocument();
    expect(screen.getByText('2 recipients · Backend screen · Publishes first · 1 already invited')).toBeInTheDocument();
  });

  it('calls approve / reject / focus with the action id', async () => {
    const onApprove = vi.fn().mockResolvedValue({});
    const onReject = vi.fn().mockResolvedValue({});
    const onFocus = vi.fn();
    renderCard({ action: proposed, onApprove, onReject, onFocus });
    await userEvent.click(screen.getByRole('button', { name: /approve/i }));
    expect(onApprove).toHaveBeenCalledWith('a1');
    await userEvent.click(screen.getByRole('button', { name: /decline/i }));
    expect(onReject).toHaveBeenCalledWith('a1');
    await userEvent.click(screen.getByRole('button', { name: /review details/i }));
    expect(onFocus).toHaveBeenCalled();
  });

  it('shows the outcome and links once executed, with no buttons left', () => {
    renderCard({
      action: { ...proposed, status: 'executed', result: { summary: 'Sent 2 invites', links: [{ label: 'Track candidates', href: '/recruiter/assessments/1' }] } },
    });
    expect(screen.getByText('Sent 2 invites')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /track candidates/i })).toHaveAttribute('href', '/recruiter/assessments/1');
    expect(screen.queryByRole('button', { name: /approve/i })).not.toBeInTheDocument();
  });

  it('shows the failure reason', () => {
    renderCard({ action: { ...proposed, status: 'failed', error: 'Assessment is closed.' } });
    expect(screen.getByText('Assessment is closed.')).toBeInTheDocument();
  });
});

describe('actionFacts', () => {
  it('summarises each preview type', () => {
    expect(actionFacts({ type: 'assessment_draft', totals: { items: 1, sections: 2 }, duration_minutes: 45 })).toEqual(['1 question', '2 sections', '45 min']);
    expect(actionFacts({ type: 'stage_change', stage: 'sent_to_hm', changes: [{}, {}] })).toEqual(['2 candidates', '→ sent to hm']);
    expect(actionFacts({ type: 'unknown' })).toEqual([]);
  });
});
