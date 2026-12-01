import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState } from '../components/EmptyState';

const overview = {
  assessments: { live: 3, drafts: 1, ending_soon: 2 },
  candidates: { awaiting_start: 7, submitted: 32, shortlisted: 11, hired: 2 },
};

describe('EmptyState', () => {
  it('turns today’s numbers into one-tap questions', async () => {
    const onAsk = vi.fn();
    render(<EmptyState composer={<div>composer</div>} overview={overview} onAsk={onAsk} onPick={vi.fn()} />);
    expect(screen.getByText('composer')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /32\s*ready to review/i }));
    expect(onAsk).toHaveBeenCalledWith(expect.stringMatching(/shortlist/i));
  });

  it('starters fill the composer instead of sending', async () => {
    const onPick = vi.fn();
    render(<EmptyState composer={null} overview={null} onAsk={vi.fn()} onPick={onPick} />);
    expect(screen.queryByText('Today')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /build an assessment from a jd/i }));
    expect(onPick).toHaveBeenCalledWith(expect.stringMatching(/job description/i));
  });
});
