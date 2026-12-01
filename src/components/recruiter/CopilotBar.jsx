import { useCallback, useRef, useState } from 'react';
import { ArrowUp, Mic, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';
import { usePageContext } from '../../pages/recruiter/copilot/hooks/usePageContext';
import { useSpeechInput } from '../../hooks/useSpeechInput';
import { Input } from '../ui/input';
import { openQuickAsk, shortcutLabel } from './quickAsk';

const MAX_CHARS = 1000;
const SHORTCUT = shortcutLabel();

function placeholderFor(pageContext) {
  if (pageContext && pageContext.kind !== 'page') return `Ask Copilot about ${pageContext.label.toLowerCase()}…`;
  return 'Ask Copilot…';
}

/**
 * The top bar on every recruiter page: the way into Copilot. Enter hands the
 * question to the ⌘K drawer, which sends it with the page it was asked from —
 * one assistant for both "how do I…" and "do this for me".
 */
export function CopilotBar({ className }) {
  const [question, setQuestion] = useState('');
  const [focused, setFocused] = useState(false);
  const [dictationBase, setDictationBase] = useState('');
  const inputRef = useRef(null);
  const pageContext = usePageContext();
  const {
    supported: micSupported,
    micBlocked,
    listening,
    transcript,
    start: startMic,
    stop: stopMic,
    resetTranscript,
  } = useSpeechInput();

  // While dictating, the recognition engine owns the text; typing or stopping
  // commits it back into `question`, so the two never fight.
  const value = transcript ? (dictationBase ? `${dictationBase} ${transcript}` : transcript) : question;
  const canSend = value.trim().length > 0;

  const submit = useCallback(() => {
    const text = value.trim();
    if (!text) {
      openQuickAsk();
      return;
    }
    if (listening) stopMic();
    resetTranscript();
    setQuestion('');
    inputRef.current?.blur();
    openQuickAsk({ prompt: text });
  }, [value, listening, stopMic, resetTranscript]);

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
        event.preventDefault();
        submit();
      } else if (event.key === 'Escape') {
        inputRef.current?.blur();
      }
    },
    [submit],
  );

  const handleChange = useCallback(
    (event) => {
      setQuestion(event.target.value);
      if (transcript) {
        if (listening) stopMic();
        resetTranscript();
      }
    },
    [transcript, listening, stopMic, resetTranscript],
  );

  const toggleMic = useCallback(() => {
    if (listening) {
      stopMic();
      setQuestion(value);
      resetTranscript();
      return;
    }
    setDictationBase(value.trim());
    setQuestion(value);
    resetTranscript();
    startMic();
  }, [listening, value, resetTranscript, startMic, stopMic]);

  return (
    <div className={cn('hidden h-[58px] flex-shrink-0 items-center bg-page px-3 md:flex', className)}>
      <div className="ask-shell w-full rounded-[10px] p-px">
        <div className="relative flex h-[32px] w-full items-center rounded-[9px] bg-surface">
          <Sparkles aria-hidden className="pointer-events-none absolute left-3 h-[15px] w-[15px] text-brand" strokeWidth={1.9} />
          <Input
            ref={inputRef}
            aria-label="Ask Copilot"
            aria-keyshortcuts="Meta+K Control+K"
            placeholder={listening ? 'Listening…' : placeholderFor(pageContext)}
            value={value}
            maxLength={MAX_CHARS}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            className="h-full border-0 bg-transparent pl-9 pr-[84px] shadow-none focus-visible:ring-0"
          />

          <div className="absolute right-1 flex items-center gap-1.5">
            {micSupported && (
              <button
                type="button"
                onClick={toggleMic}
                disabled={micBlocked}
                aria-pressed={listening}
                aria-label={listening ? 'Stop dictation' : 'Dictate your question'}
                title={micBlocked ? 'Microphone access is blocked in your browser settings' : undefined}
                className={cn(
                  'grid h-6 w-6 place-items-center rounded-full transition-colors',
                  'text-text-muted hover:bg-surface-muted hover:text-text-secondary',
                  'disabled:pointer-events-none disabled:opacity-40',
                  listening && 'ask-mic-live bg-brand-tint text-brand hover:text-brand',
                )}
              >
                <Mic className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}

            {canSend || focused ? (
              <button
                type="button"
                // Keep focus in the field so a click doesn't blur before submit reads it.
                onMouseDown={(event) => event.preventDefault()}
                onClick={submit}
                aria-label={canSend ? 'Ask Copilot' : 'Open Copilot'}
                className={cn(
                  'grid h-6 w-6 place-items-center rounded-[7px] transition-colors',
                  canSend ? 'bg-brand text-on-brand hover:bg-brand-hover' : 'text-text-faint hover:text-text-secondary',
                )}
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openQuickAsk()}
                aria-label={`Open Copilot (${SHORTCUT})`}
                className="mr-[3px] rounded-[6px] border border-border-subtle bg-surface-muted px-[6px] py-[1px] font-sans text-[11px] font-semibold tracking-[0.02em] text-text-secondary transition-colors hover:text-text-primary"
              >
                {SHORTCUT}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
