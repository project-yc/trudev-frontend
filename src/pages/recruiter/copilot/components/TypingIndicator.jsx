import { motion as Motion, useReducedMotion } from 'motion/react';

/** Three breathing dots — the copilot is between steps. */
export function TypingIndicator() {
  const reduceMotion = useReducedMotion();
  return (
    <div role="status" aria-label="Copilot is working" className="inline-flex h-[20px] items-center gap-[5px] px-[6px]">
      {[0, 1, 2].map((index) => (
        <Motion.span
          key={index}
          className="h-[6px] w-[6px] rounded-full bg-brand"
          animate={reduceMotion ? { opacity: 0.7 } : { y: [0, -3, 0], opacity: [0.35, 1, 0.35] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: index * 0.15, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}
