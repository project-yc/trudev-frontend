import { useState } from 'react';
import { motion as Motion, useReducedMotion } from 'motion/react';
import { Check, Copy, MapPin } from 'lucide-react';
import { cn } from '../../../../lib/utils';
import { formatTime } from '../lib/format';
import { splitSuggestions } from '../lib/suggestions';
import { rise } from '../lib/ui';
import { ActionCard } from './ActionCard';
import { AttachmentChip } from './AttachmentChip';
import { CopilotMark } from './CopilotMark';
import { Markdown } from './Markdown';
import { ReasoningBlock } from './ReasoningBlock';
import { ToolSteps } from './ToolSteps';
import { TypingIndicator } from './TypingIndicator';

export function UserMessage({ message, onOpenUpload }) {
  const reduceMotion = useReducedMotion();
  const text = message.parts.find((part) => part.type === 'text')?.text;
  const context = message.parts.find((part) => part.type === 'context');
  const attachments = message.parts.filter((part) => part.type === 'attachment');
  return (
    <Motion.div {...rise(reduceMotion)} className="flex flex-col items-end gap-[6px] pl-[15%]">
      {context && (
        <span className="inline-flex max-w-full items-center gap-[5px] truncate text-[11.5px] font-medium text-text-faint">
          <MapPin className="h-[12px] w-[12px] shrink-0" strokeWidth={2} />
          {context.label}
        </span>
      )}
      {attachments.length > 0 && (
        <div className="flex flex-wrap justify-end gap-[6px]">
          {attachments.map((part) => (
            <AttachmentChip key={part.upload.id} upload={part.upload} onOpen={() => onOpenUpload?.(part.upload)} />
          ))}
        </div>
      )}
      {text && (
        <div
          className="max-w-full rounded-[18px] rounded-br-[6px] px-[15px] py-[10px] text-[15px] leading-[23px] text-text-primary"
          style={{
            background: 'color-mix(in srgb, var(--color-brand) 15%, white)',
            boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--color-brand) 22%, transparent)',
          }}
        >
          <p className="whitespace-pre-wrap break-words">{text}</p>
        </div>
      )}
    </Motion.div>
  );
}

/** Consecutive tool steps group into one activity list; everything else stays in order. */
function groupParts(parts) {
  const groups = [];
  parts.forEach((part, index) => {
    const isStep = part.type === 'tool' && part.result?.card?.type !== 'action';
    const last = groups[groups.length - 1];
    if (isStep && last?.type === 'steps') last.parts.push(part);
    else if (isStep) groups.push({ type: 'steps', key: `steps-${index}`, parts: [part] });
    else groups.push({ type: 'part', key: `${part.type}-${part.id || index}`, part });
  });
  return groups;
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1400);
        } catch {
          /* clipboard blocked — nothing to do */
        }
      }}
      aria-label={copied ? 'Copied' : 'Copy reply'}
      className="inline-flex h-[26px] items-center gap-[5px] rounded-[7px] px-[7px] text-[12px] font-medium text-text-faint transition-colors hover:bg-surface-muted hover:text-text-secondary"
    >
      {copied ? <Check className="h-[13px] w-[13px] text-success" strokeWidth={2.6} /> : <Copy className="h-[13px] w-[13px]" strokeWidth={2} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

export function AssistantMessage({ message, actions, focus, onFocus, onApprove, onReject }) {
  const reduceMotion = useReducedMotion();
  // Suggestions render as chips under the conversation, not inside the reply.
  const parts = message.parts
    .filter((part) => part.type !== 'suggestions')
    .map((part) => (part.type === 'text' ? { ...part, text: splitSuggestions(part.text).text } : part))
    .filter((part) => part.type !== 'text' || part.text);
  const lastPart = parts[parts.length - 1];
  const waiting = message.live && (!lastPart || lastPart.type === 'thinking' || (lastPart.type === 'tool' && !lastPart.running));
  const replyText = parts.filter((part) => part.type === 'text').map((part) => part.text).join('\n\n');

  return (
    <Motion.article {...rise(reduceMotion)} className="group/message flex flex-col gap-[10px]" aria-label="Copilot reply">
      <header className="flex items-center gap-[8px]">
        <CopilotMark active={Boolean(message.live)} size={22} />
        <span className="text-[13px] font-semibold text-text-primary">Copilot</span>
        {!message.live && <span className="text-[12px] text-text-faint">{formatTime(message.created_at)}</span>}
      </header>
      <div className="flex flex-col gap-[12px] pl-[30px]">
        {groupParts(parts).map((group) => {
          if (group.type === 'steps') {
            return <ToolSteps key={group.key} parts={group.parts} live={message.live} focus={focus} onFocus={onFocus} />;
          }
          const { part } = group;
          if (part.type === 'thinking') return <ReasoningBlock key={group.key} text={part.text} streaming={part.streaming} />;
          if (part.type === 'tool') {
            const actionId = part.result?.card?.action_id;
            return (
              <ActionCard
                key={group.key}
                action={actions[actionId]}
                focused={focus?.type === 'action' && focus.id === actionId}
                onApprove={onApprove}
                onReject={onReject}
                onFocus={() => onFocus({ type: 'action', id: actionId })}
              />
            );
          }
          if (part.type === 'text') {
            return (
              <div key={group.key}>
                <Markdown>{part.text}</Markdown>
                {part.streaming && <span className="ml-[2px] inline-block h-[15px] w-[2px] translate-y-[3px] animate-pulse rounded-full bg-brand" />}
              </div>
            );
          }
          if (part.type === 'notice' || part.type === 'error') {
            return (
              <p
                key={group.key}
                className={cn(
                  'rounded-[10px] px-[12px] py-[8px] text-[13px]',
                  part.type === 'error' ? 'bg-error-bg text-error' : 'bg-surface-muted text-text-secondary',
                )}
              >
                {part.text}
              </p>
            );
          }
          return null;
        })}
        {waiting && <TypingIndicator />}
        {!message.live && replyText && (
          <div className="-ml-[7px] flex opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover/message:opacity-100">
            <CopyButton text={replyText} />
          </div>
        )}
      </div>
    </Motion.article>
  );
}
