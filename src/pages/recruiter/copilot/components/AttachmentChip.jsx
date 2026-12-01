import { motion as Motion, useReducedMotion } from 'motion/react';
import { AlertCircle, FileSpreadsheet, FileText, Loader2, X } from 'lucide-react';
import { cn } from '../../../../lib/utils';
import { EASE } from '../lib/ui';

function describe(upload) {
  const summary = upload?.summary || {};
  if (upload?.kind === 'roster') {
    const extra = [summary.invalid && `${summary.invalid} invalid`, summary.duplicate && `${summary.duplicate} duplicate`]
      .filter(Boolean)
      .join(' · ');
    return `${summary.valid ?? 0} candidates${extra ? ` · ${extra}` : ''}`;
  }
  return summary.characters ? `${Math.round(summary.characters / 100) / 10}k characters` : 'Document';
}

/**
 * An attached file. In the composer it shows upload progress and the parse
 * result; in a sent message it opens its preview in the panel.
 */
export function AttachmentChip({ item, upload, onRemove, onOpen }) {
  const reduceMotion = useReducedMotion();
  const data = upload || item?.upload;
  const status = item?.status || 'ready';
  const name = data?.filename || item?.name;
  const isDocument = data?.kind === 'document' || /\.(pdf|docx|txt|md)$/i.test(name || '');
  const Icon = isDocument ? FileText : FileSpreadsheet;
  const Tag = onOpen ? 'button' : 'div';

  return (
    <Motion.div
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2, ease: EASE }}
      className="max-w-[280px]"
    >
      <Tag
        type={onOpen ? 'button' : undefined}
        onClick={onOpen}
        className={cn(
          'relative flex w-full items-center gap-[10px] overflow-hidden rounded-[12px] border bg-surface px-[10px] py-[8px] text-left transition-colors',
          status === 'error' ? 'border-error-border bg-error-bg' : 'border-border-default',
          onOpen && 'hover:border-border-strong',
        )}
      >
        <span className={cn('grid h-[32px] w-[32px] shrink-0 place-items-center rounded-[9px]', isDocument ? 'bg-surface-muted text-text-secondary' : 'bg-success-bg text-success')}>
          {status === 'uploading' ? (
            <Loader2 className="h-[15px] w-[15px] animate-spin text-brand" />
          ) : status === 'error' ? (
            <AlertCircle className="h-[15px] w-[15px] text-error" />
          ) : (
            <Icon className="h-[15px] w-[15px]" strokeWidth={2} />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium leading-[17px] text-text-primary">{name}</span>
          <span className={cn('block truncate text-[11.5px] leading-[16px]', status === 'error' ? 'text-error' : 'text-text-faint')}>
            {status === 'uploading' ? `Reading… ${item?.progress ?? 0}%` : status === 'error' ? item?.error : describe(data)}
          </span>
        </span>
        {onRemove && (
          <span
            role="button"
            tabIndex={0}
            aria-label={`Remove ${name}`}
            onClick={(event) => {
              event.stopPropagation();
              onRemove();
            }}
            onKeyDown={(event) => event.key === 'Enter' && onRemove()}
            className="grid h-[22px] w-[22px] shrink-0 cursor-pointer place-items-center rounded-full text-text-faint hover:bg-surface-muted hover:text-text-secondary"
          >
            <X className="h-[13px] w-[13px]" />
          </span>
        )}
        {status === 'uploading' && (
          <span className="absolute bottom-0 left-0 h-[2px] bg-brand transition-[width] duration-200" style={{ width: `${item?.progress ?? 0}%` }} />
        )}
      </Tag>
    </Motion.div>
  );
}
