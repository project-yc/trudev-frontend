import { cn } from '../../../../lib/utils';
import { STATUS_META } from '../lib/actionSummary';

const TONES = {
  amber: 'bg-brand-tint-light text-brand-deep',
  green: 'bg-success-bg text-success',
  red: 'bg-error-bg text-error',
  slate: 'bg-surface-muted text-text-secondary',
};

export function StatusBadge({ status, className }) {
  const meta = STATUS_META[status] || STATUS_META.proposed;
  return (
    <span className={cn('inline-flex items-center gap-[5px] rounded-full px-[8px] py-[2px] text-[11px] font-semibold', TONES[meta.tone], className)}>
      {status === 'proposed' && <span className="h-[6px] w-[6px] animate-pulse rounded-full bg-brand" />}
      {meta.label}
    </span>
  );
}
