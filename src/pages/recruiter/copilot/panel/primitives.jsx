import { useEffect, useState } from 'react';
import { animate, motion as Motion, useReducedMotion } from 'motion/react';
import { cn } from '../../../../lib/utils';
import { EASE, HEADING_FONT } from '../lib/ui';

/** A labelled block inside the panel. Small caps label, no chrome. */
export function PanelSection({ title, aside, children, className }) {
  return (
    <section className={cn('flex flex-col gap-[10px]', className)}>
      {(title || aside) && (
        <div className="flex items-center justify-between gap-2">
          {title && <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.07em] text-text-faint">{title}</h3>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

/** Animated integer — numbers tick up when they first appear or change. */
export function CountUp({ value, suffix = '' }) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (typeof value !== 'number' || reduceMotion) return undefined;
    const controls = animate(0, value, {
      duration: 0.9,
      ease: EASE,
      onUpdate: (latest) => setShown(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, reduceMotion]);
  if (typeof value !== 'number') return <span>—</span>;
  return (
    <span className="tabular-nums">
      {reduceMotion ? value : shown}
      {suffix}
    </span>
  );
}

/** A row of key numbers, separated by hairlines rather than boxed. */
export function StatRow({ items }) {
  return (
    <div className="grid divide-x divide-border-subtle rounded-[14px] border border-border-subtle bg-surface" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map(({ label, value, tone }) => (
        <div key={label} className="px-[12px] py-[10px]">
          <p className="text-[11.5px] text-text-faint">{label}</p>
          <p className={cn(`${HEADING_FONT} mt-[2px] text-[20px] font-medium leading-[26px]`, tone || 'text-text-primary')}>
            <CountUp value={value} />
          </p>
        </div>
      ))}
    </div>
  );
}

const TYPE_STYLES = {
  technical_task: 'bg-[#EEF2FF] text-[#4338CA]',
  mcq: 'bg-[#ECFEFF] text-[#0E7490]',
  free_text: 'bg-success-bg text-success',
  ranking: 'bg-[#FDF4FF] text-[#A21CAF]',
  adaptive_interview: 'bg-brand-tint-light text-brand-deep',
};

export function TypeBadge({ type, label }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center rounded-[6px] px-[6px] py-[1px] text-[10.5px] font-semibold', TYPE_STYLES[type] || 'bg-surface-muted text-text-secondary')}>
      {label || type}
    </span>
  );
}

/** 0–100 score as a slim bar; colour tracks the band. */
export function ScoreBar({ score }) {
  const reduceMotion = useReducedMotion();
  if (typeof score !== 'number') return <span className="text-[12px] text-text-faint">Not scored</span>;
  const color = score >= 75 ? 'var(--color-success)' : score >= 50 ? 'var(--color-brand)' : 'var(--color-error)';
  return (
    <div className="flex items-center gap-[8px]">
      <div className="h-[5px] w-[56px] overflow-hidden rounded-full bg-surface-muted">
        <Motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={reduceMotion ? false : { width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.7, ease: EASE }}
        />
      </div>
      <span className="w-[24px] text-right text-[13px] font-semibold tabular-nums text-text-primary">{score}</span>
    </div>
  );
}

/** A list whose rows are divided by hairlines. */
export function List({ children, className }) {
  return <div className={cn('flex flex-col divide-y divide-border-subtle', className)}>{children}</div>;
}

export function Row({ children, className, index = 0 }) {
  const reduceMotion = useReducedMotion();
  return (
    <Motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE, delay: Math.min(index, 12) * 0.025 }}
      className={cn('flex items-center gap-[10px] py-[10px]', className)}
    >
      {children}
    </Motion.div>
  );
}

/** Inline facts, separated by middots — not a row of pills. */
export function Meta({ items }) {
  const visible = items.filter(Boolean);
  if (!visible.length) return null;
  return <p className="text-[13px] leading-[19px] text-text-secondary">{visible.join(' · ')}</p>;
}

export function Tags({ items }) {
  if (!items?.length) return null;
  return (
    <div className="flex flex-wrap gap-[5px]">
      {items.map((item) => (
        <span key={item} className="rounded-full bg-surface-muted px-[8px] py-[2px] text-[11.5px] font-medium text-text-secondary">
          {item}
        </span>
      ))}
    </div>
  );
}

export function EmptyHint({ children }) {
  return <p className="py-[12px] text-[13px] text-text-faint">{children}</p>;
}
