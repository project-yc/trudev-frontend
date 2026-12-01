import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Check, Loader2 } from 'lucide-react';
import { cn } from '../../../../lib/utils';
import { actionFacts } from '../lib/actionSummary';
import { ToolIcon } from './ToolIcon';
import { EASE } from '../lib/ui';
import { StatusBadge } from './StatusBadge';

/** A small celebratory burst when invites actually go out. */
function celebrate(element) {
  if (!element) return;
  import('canvas-confetti').then(({ default: confetti }) => {
    const rect = element.getBoundingClientRect();
    confetti({
      particleCount: 46,
      spread: 62,
      startVelocity: 26,
      scalar: 0.75,
      ticks: 120,
      colors: ['#FF8528', '#FFB37A', '#FDE68A', '#0F172A'],
      origin: {
        x: (rect.left + rect.width / 2) / window.innerWidth,
        y: (rect.top + 20) / window.innerHeight,
      },
      disableForReducedMotion: true,
    });
  });
}

/**
 * The approval gate, inline in the chat. Nothing the copilot prepares happens
 * until the recruiter presses Approve here (or in the workspace panel).
 */
export function ActionCard({ action, focused, onApprove, onReject, onFocus, celebrateOnSuccess = true }) {
  const reduceMotion = useReducedMotion();
  const [pending, setPending] = useState(null); // 'approve' | 'reject'
  const cardRef = useRef(null);
  const previousStatus = useRef(action?.status);

  useEffect(() => {
    if (
      celebrateOnSuccess &&
      action?.status === 'executed' &&
      previousStatus.current !== 'executed' &&
      action.tool === 'invite_candidates'
    ) {
      celebrate(cardRef.current);
    }
    previousStatus.current = action?.status;
  }, [action?.status, action?.tool, celebrateOnSuccess]);

  if (!action) return null;
  const facts = actionFacts(action.preview).filter(Boolean);
  const decide = async (kind) => {
    setPending(kind);
    await (kind === 'approve' ? onApprove(action.id) : onReject(action.id));
    setPending(null);
  };
  const isOpen = action.status === 'proposed';

  return (
    <Motion.div
      ref={cardRef}
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
      className={cn(
        'relative w-full overflow-hidden rounded-[14px] border bg-surface transition-[box-shadow,border-color]',
        isOpen ? 'border-border-default shadow-[0_10px_28px_-16px_rgba(15,23,42,0.28)]' : 'border-border-subtle',
        focused && 'border-border-strong',
      )}
    >
      {isOpen && <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-brand" />}
      <div className="px-[16px] py-[14px]">
        <div className="flex items-start gap-[12px]">
          <span className={cn('mt-[1px] grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px]', isOpen ? 'bg-brand-tint-light text-brand-deep' : 'bg-surface-muted text-text-secondary')}>
            <ToolIcon name={action.tool} className="h-[15px] w-[15px]" strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1">
            {isOpen ? (
              <p className="mb-[2px] text-[11px] font-semibold uppercase tracking-[0.06em] text-brand-deep">Needs your approval</p>
            ) : (
              <StatusBadge status={action.status} className="mb-[4px]" />
            )}
            <p className="text-[14.5px] font-semibold leading-[20px] text-text-primary">{action.title}</p>
            {(facts.length > 0 || action.summary) && (
              <p className="mt-[3px] text-[13px] leading-[19px] text-text-secondary">
                {facts.length ? facts.join(' · ') : action.summary}
              </p>
            )}
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {isOpen && (
            <Motion.div
              key="decide"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="mt-[14px] flex flex-wrap items-center gap-[8px] pl-[42px]"
            >
              <button
                type="button"
                onClick={() => decide('approve')}
                disabled={Boolean(pending)}
                className="inline-flex h-[34px] cursor-pointer items-center gap-[7px] rounded-[9px] bg-brand px-[14px] text-[13px] font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,0.25)_inset,0_6px_14px_-6px_color-mix(in_srgb,var(--color-brand)_80%,transparent)] transition-[transform,background-color] hover:bg-brand-hover active:scale-[0.98] disabled:opacity-70"
              >
                {pending === 'approve' ? <Loader2 className="h-[15px] w-[15px] animate-spin" /> : <Check className="h-[15px] w-[15px]" strokeWidth={2.6} />}
                Approve
              </button>
              <button
                type="button"
                onClick={() => decide('reject')}
                disabled={Boolean(pending)}
                className="inline-flex h-[34px] cursor-pointer items-center gap-[6px] rounded-[9px] px-[12px] text-[13px] font-medium text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary disabled:opacity-70"
              >
                {pending === 'reject' && <Loader2 className="h-[14px] w-[14px] animate-spin" />}
                Decline
              </button>
              {onFocus && (
                <button
                  type="button"
                  onClick={onFocus}
                  className="ml-auto inline-flex cursor-pointer items-center gap-[4px] text-[12.5px] font-medium text-text-secondary transition-colors hover:text-text-primary"
                >
                  Review details
                  <ArrowUpRight className="h-[13px] w-[13px]" strokeWidth={2.2} />
                </button>
              )}
            </Motion.div>
          )}
          {action.status === 'executed' && (
            <Motion.div
              key="done"
              initial={reduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="mt-[12px] flex flex-wrap items-center gap-[8px] pl-[42px] text-[13px] text-text-secondary"
            >
              <Motion.span
                initial={reduceMotion ? false : { scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                className="grid h-[18px] w-[18px] place-items-center rounded-full bg-success text-white"
              >
                <Check className="h-[11px] w-[11px]" strokeWidth={3} />
              </Motion.span>
              <span className="font-medium text-text-primary">{action.result?.summary || 'Done'}</span>
              {(action.result?.links || []).map((link) => (
                <Link key={link.href} to={link.href} className="ml-auto inline-flex items-center gap-[3px] font-semibold text-brand-deep hover:underline">
                  {link.label}
                  <ArrowUpRight className="h-[13px] w-[13px]" strokeWidth={2.2} />
                </Link>
              ))}
            </Motion.div>
          )}
          {action.status === 'failed' && (
            <Motion.p key="failed" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="ml-[42px] mt-[12px] rounded-[10px] bg-error-bg px-[10px] py-[8px] text-[12.5px] text-error">
              {action.error || 'This could not be completed.'}
            </Motion.p>
          )}
          {action.status === 'executing' && (
            <Motion.p key="running" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="ml-[42px] mt-[12px] flex items-center gap-2 text-[12.5px] text-brand-deep">
              <Loader2 className="h-[14px] w-[14px] animate-spin" /> Working on it…
            </Motion.p>
          )}
        </AnimatePresence>
      </div>
    </Motion.div>
  );
}
