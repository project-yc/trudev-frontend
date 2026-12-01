import { useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../../../lib/utils';
import { EASE } from '../lib/ui';

/**
 * Claude's summarised reasoning. Collapsed by default — it is there for the
 * recruiter who wants to know *why*, not in the way of the answer.
 */
export function ReasoningBlock({ text, streaming }) {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  if (!text?.trim()) return null;
  return (
    <div className="text-[13px] leading-[19px]">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="inline-flex items-center gap-[6px] rounded-[8px] px-[6px] py-[3px] font-medium text-text-faint transition-colors hover:text-text-secondary"
      >
        <ChevronRight className={cn('h-[13px] w-[13px] transition-transform duration-200', open && 'rotate-90')} strokeWidth={2.2} />
        <span className={cn(streaming && 'copilot-shimmer-text')}>{streaming ? 'Thinking' : 'How I approached this'}</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <Motion.div
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="overflow-hidden"
          >
            <p className="ml-[12px] mt-[4px] whitespace-pre-wrap border-l border-border-default pl-[14px] text-text-secondary">{text}</p>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
