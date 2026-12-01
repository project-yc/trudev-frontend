import { motion as Motion, useReducedMotion } from 'motion/react';
import { EASE } from '../lib/ui';

/** One-tap follow-ups the copilot offered at the end of its last reply. */
export function SuggestionChips({ suggestions, onPick }) {
  const reduceMotion = useReducedMotion();
  if (!suggestions.length) return null;
  return (
    <div className="flex flex-wrap gap-[6px] pl-[30px]">
      {suggestions.map((suggestion, index) => (
        <Motion.button
          key={suggestion}
          type="button"
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: EASE, delay: 0.1 + index * 0.06 }}
          onClick={() => onPick(suggestion)}
          className="cursor-pointer rounded-full border border-border-default bg-surface px-[12px] py-[6px] text-[13px] font-medium text-text-primary shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-brand hover:bg-brand-tint-light"
        >
          {suggestion}
        </Motion.button>
      ))}
    </div>
  );
}
