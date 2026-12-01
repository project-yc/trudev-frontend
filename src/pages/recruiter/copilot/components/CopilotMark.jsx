import { motion as Motion, useReducedMotion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { cn } from '../../../../lib/utils';

/**
 * The copilot's mark: a white spark on a brand-to-deep gradient disc. While
 * the copilot works, a soft ring breathes around it so a recruiter can tell
 * at a glance that it is still busy.
 */
export function CopilotMark({ active = false, size = 24, className }) {
  const reduceMotion = useReducedMotion();
  return (
    <span
      className={cn('relative grid shrink-0 place-items-center rounded-full text-white', className)}
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(140deg, color-mix(in srgb, var(--color-brand) 78%, white), var(--color-brand) 45%, var(--color-brand-hover))',
        boxShadow: '0 1px 0 rgba(255,255,255,0.35) inset, 0 4px 12px -4px color-mix(in srgb, var(--color-brand) 70%, transparent)',
      }}
      aria-hidden="true"
    >
      {active && !reduceMotion && (
        <Motion.span
          className="absolute inset-0 rounded-full"
          style={{ boxShadow: '0 0 0 2px color-mix(in srgb, var(--color-brand) 45%, transparent)' }}
          initial={{ scale: 1, opacity: 0.9 }}
          animate={{ scale: 1.55, opacity: 0 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
        />
      )}
      <Sparkles style={{ width: size * 0.5, height: size * 0.5 }} strokeWidth={2.2} />
    </span>
  );
}
