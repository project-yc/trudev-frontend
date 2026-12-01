import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { ArrowUp, ChevronDown, Mic, Paperclip, Square, Wand2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../../../../components/ui/popover';
import { useSpeechInput } from '../../../../hooks/useSpeechInput';
import { cn } from '../../../../lib/utils';
import { ACCEPTED_FILES, MAX_ATTACHMENTS } from '../hooks/useAttachments';
import { CAPABILITIES } from '../lib/tools';
import { AttachmentChip } from './AttachmentChip';

const MAX_CHARS = 8000;

function ToolsMenu({ onPick }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-[32px] cursor-pointer items-center gap-[5px] rounded-[9px] px-[9px] text-[13px] font-medium text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary"
        >
          <Wand2 className="h-[15px] w-[15px]" strokeWidth={1.9} />
          What I can do
          <ChevronDown className={cn('h-[14px] w-[14px] transition-transform', open && 'rotate-180')} strokeWidth={2} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" side="top" sideOffset={8} className="w-[300px] rounded-[14px] border border-border-default bg-surface p-[6px] shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]">
        <p className="px-[8px] pb-[4px] pt-[6px] text-[11px] font-semibold uppercase tracking-[0.06em] text-text-faint">Start with</p>
        {CAPABILITIES.map(({ icon, title, prompt }) => {
          const Icon = icon;
          return (
          <button
            key={title}
            type="button"
            onClick={() => {
              onPick(prompt);
              setOpen(false);
            }}
            className="flex w-full cursor-pointer items-center gap-[10px] rounded-[9px] px-[8px] py-[7px] text-left text-[13px] text-text-primary transition-colors hover:bg-surface-muted"
          >
            <span className="grid h-[26px] w-[26px] place-items-center rounded-[7px] bg-brand-tint-light text-brand-deep">
              <Icon className="h-[14px] w-[14px]" strokeWidth={2} />
            </span>
            {title}
          </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}

/**
 * The message box from the Figma frame: text on top, actions along the bottom.
 * Enter sends, Shift+Enter breaks the line. While a turn streams the border
 * sweeps and the send button becomes Stop.
 *
 * `ref.insert(text)` lets the page drop a starter prompt into the box
 * (empty-state cards, panel suggestions) and focus it, caret at the end.
 */
export function Composer({ ref, attachments, busy, disabled, onSend, onStop, placeholder = 'Ask Copilot to build, invite or find…', autoFocus = false }) {
  const [text, setText] = useState('');
  const textareaRef = useRef(null);
  const fileRef = useRef(null);
  const speech = useSpeechInput();
  const [dictationBase, setDictationBase] = useState('');

  const value = speech.transcript ? `${dictationBase}${dictationBase ? ' ' : ''}${speech.transcript}` : text;

  const insert = useCallback((prompt) => {
    setText(prompt);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  }, []);
  useImperativeHandle(ref, () => ({ insert, focus: () => textareaRef.current?.focus() }), [insert]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [value]);

  const canSend = !busy && !disabled && !attachments.uploading && (value.trim() || attachments.ready.length);

  const submit = useCallback(async () => {
    if (!canSend) return;
    if (speech.listening) speech.stop();
    const message = value;
    const files = attachments.ready;
    setText('');
    speech.resetTranscript();
    setDictationBase('');
    attachments.clear();
    await onSend({ text: message, attachments: files });
  }, [canSend, value, attachments, onSend, speech]);

  const toggleMic = () => {
    if (speech.listening) {
      speech.stop();
      setText(value);
      speech.resetTranscript();
    } else {
      setDictationBase(text);
      speech.start();
    }
  };

  return (
    <div className="relative">
      <div className="copilot-composer relative rounded-[17px] p-px" data-streaming={busy ? 'true' : 'false'}>
        <div className="flex flex-col gap-[8px] rounded-[16px] bg-[color-mix(in_srgb,var(--color-surface)_95%,transparent)] px-[12px] pb-[10px] pt-[12px] backdrop-blur-md">
          <AnimatePresence initial={false}>
            {attachments.items.length > 0 && (
              <div className="flex flex-wrap gap-[6px]">
                {attachments.items.map((item) => (
                  <AttachmentChip key={item.key} item={item} onRemove={() => attachments.remove(item.key)} />
                ))}
              </div>
            )}
          </AnimatePresence>
          <textarea
            ref={textareaRef}
            rows={1}
            autoFocus={autoFocus}
            value={value}
            maxLength={MAX_CHARS}
            disabled={disabled}
            placeholder={disabled ? 'The copilot is not configured on this server yet.' : placeholder}
            aria-label="Message the copilot"
            onChange={(event) => {
              if (speech.transcript) {
                speech.resetTranscript();
                setDictationBase('');
              }
              setText(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                submit();
              }
            }}
            className="min-h-[24px] w-full resize-none bg-transparent px-[4px] text-[15px] leading-[23px] text-text-primary outline-none placeholder:text-text-faint focus-visible:outline-none disabled:cursor-not-allowed"
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-[4px]">
              <input
                ref={fileRef}
                type="file"
                multiple
                accept={ACCEPTED_FILES}
                className="hidden"
                onChange={(event) => {
                  attachments.add(event.target.files);
                  event.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={disabled || attachments.items.length >= MAX_ATTACHMENTS}
                aria-label="Attach a candidate list or job description"
                title="Attach a candidate list (.csv, .xlsx) or a job description (.pdf, .docx, .txt)"
                className="grid h-[32px] w-[32px] cursor-pointer place-items-center rounded-[9px] text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary disabled:opacity-40"
              >
                <Paperclip className="h-[17px] w-[17px]" strokeWidth={1.9} />
              </button>
              <ToolsMenu onPick={insert} />
            </div>
            <div className="flex items-center gap-[4px]">
              {speech.supported && (
                <button
                  type="button"
                  onClick={toggleMic}
                  disabled={disabled || speech.micBlocked}
                  aria-pressed={speech.listening}
                  aria-label={speech.listening ? 'Stop dictation' : 'Dictate a message'}
                  className={cn(
                    'grid h-[32px] w-[32px] cursor-pointer place-items-center rounded-[9px] text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary disabled:opacity-40',
                    speech.listening && 'ask-mic-live bg-brand-tint-light text-brand-deep',
                  )}
                >
                  <Mic className="h-[17px] w-[17px]" strokeWidth={1.9} />
                </button>
              )}
              <button
                type="button"
                onClick={busy ? onStop : submit}
                disabled={!busy && !canSend}
                aria-label={busy ? 'Stop' : 'Send message'}
                className="grid h-[32px] w-[32px] cursor-pointer place-items-center rounded-[10px] bg-brand text-white shadow-[0_1px_0_rgba(255,255,255,0.25)_inset,0_6px_14px_-6px_color-mix(in_srgb,var(--color-brand)_80%,transparent)] transition-[transform,opacity,background-color] hover:bg-brand-hover active:scale-95 disabled:bg-border-strong disabled:shadow-none"
              >
                {busy ? <Square className="h-[11px] w-[11px] fill-current" strokeWidth={0} /> : <ArrowUp className="h-[19px] w-[19px]" strokeWidth={2.2} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
