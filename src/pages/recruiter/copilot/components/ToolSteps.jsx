import { useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'motion/react';
import { AlertCircle, ArrowUpRight, Check, ChevronRight, Loader2 } from 'lucide-react';
import { cn } from '../../../../lib/utils';
import { isPanelCard } from '../lib/chatReducer';
import { EASE } from '../lib/ui';
import { ToolIcon } from './ToolIcon';

function Step({ part, focused, onOpen }) {
  const result = part.result;
  const failed = result?.is_error;
  const openable = !failed && isPanelCard(result?.card);
  const label = part.running ? `${part.label}…` : result?.summary || part.label;
  const Tag = openable ? 'button' : 'div';

  return (
    <Tag
      type={openable ? 'button' : undefined}
      onClick={openable ? onOpen : undefined}
      aria-label={openable ? `${label} — open in panel` : undefined}
      className={cn(
        'group flex w-full items-center gap-[9px] rounded-[8px] px-[6px] py-[4px] text-left text-[13px] leading-[18px]',
        openable && 'cursor-pointer transition-colors hover:bg-surface-muted',
        focused && 'bg-brand-tint-light',
      )}
    >
      <span className="grid h-[16px] w-[16px] shrink-0 place-items-center">
        {part.running ? (
          <Loader2 className="h-[13px] w-[13px] animate-spin text-brand" strokeWidth={2.4} />
        ) : failed ? (
          <AlertCircle className="h-[13px] w-[13px] text-error" strokeWidth={2.2} />
        ) : (
          <ToolIcon name={part.name} className="h-[13px] w-[13px] text-text-faint" strokeWidth={2} />
        )}
      </span>
      <span
        className={cn(
          'min-w-0 flex-1 truncate',
          part.running ? 'copilot-shimmer-text text-text-secondary' : failed ? 'text-error' : 'text-text-secondary',
          openable && 'group-hover:text-text-primary',
        )}
      >
        {label}
      </span>
      {!part.running && !failed && !openable && <Check className="h-[13px] w-[13px] shrink-0 text-success" strokeWidth={2.6} />}
      {openable && (
        <ArrowUpRight className="h-[13px] w-[13px] shrink-0 text-text-faint transition-colors group-hover:text-brand" strokeWidth={2.2} />
      )}
    </Tag>
  );
}

const PREVIEW_STEPS = 2;

/**
 * What the copilot did to get its answer, as a quiet activity list rather than
 * a row of pills. Live turns show every step as it happens; once finished, a
 * long run folds into "Worked through N steps" so the answer leads.
 */
export function ToolSteps({ parts, live, focus, onFocus }) {
  const reduceMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const foldable = !live && parts.length > PREVIEW_STEPS + 1;
  const visible = foldable && !expanded ? parts.slice(-PREVIEW_STEPS) : parts;
  const failed = parts.filter((part) => part.result?.is_error).length;

  return (
    <div className="w-full">
      {foldable && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="mb-[2px] flex items-center gap-[6px] rounded-[8px] px-[6px] py-[4px] text-[12.5px] font-medium text-text-faint transition-colors hover:text-text-secondary"
        >
          <ChevronRight className={cn('h-[13px] w-[13px] transition-transform duration-200', expanded && 'rotate-90')} strokeWidth={2.2} />
          Worked through {parts.length} steps{failed ? ` · ${failed} needed a retry` : ''}
        </button>
      )}
      <div className={cn('flex flex-col', foldable && 'border-l border-border-subtle pl-[8px] ml-[12px]')}>
        <AnimatePresence initial={false}>
          {visible.map((part) => (
            <Motion.div
              key={part.id}
              layout={!reduceMotion}
              initial={reduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE }}
            >
              <Step
                part={part}
                focused={focus?.type === 'tool' && focus.id === part.id}
                onOpen={() => onFocus({ type: 'tool', id: part.id })}
              />
            </Motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
