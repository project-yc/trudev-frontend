import { useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Maximize2, Plus, X } from 'lucide-react';
import { useAttachments } from '../hooks/useAttachments';
import { useCopilotChat } from '../hooks/useCopilotChat';
import { useStickToBottom } from '../hooks/useStickToBottom';
import { cn } from '../../../../lib/utils';
import { Composer } from './Composer';
import { CopilotMark } from './CopilotMark';
import { MessageList } from './MessageList';

const headerButton =
  'grid h-[30px] w-[30px] cursor-pointer place-items-center rounded-[9px] text-text-secondary transition-colors hover:bg-[color-mix(in_srgb,var(--color-surface)_80%,transparent)] hover:text-text-primary';

/**
 * The ⌘K quick ask: the copilot in a drawer over whatever page the recruiter
 * is on, knowing which page that is. Approvals work inline; anything that
 * needs the full side panel opens the conversation in the full view.
 *
 * `pendingPrompt` is a question typed into the top bar: it is sent once, as
 * soon as any saved conversation has loaded. If a reply is still streaming it
 * goes into the composer instead, so nothing is lost or sent mid-turn.
 */
export default function QuickAsk({
  pageContext,
  conversationId,
  onConversationCreated,
  onNewChat,
  onClose,
  pendingPrompt = null,
  onPromptHandled,
}) {
  const navigate = useNavigate();
  const composerRef = useRef(null);
  const chat = useCopilotChat({ conversationId, onConversationCreated, pageContext });
  const attachments = useAttachments({ conversationId });

  const lastMessage = chat.messages[chat.messages.length - 1];
  const lastPart = lastMessage?.parts?.[lastMessage.parts.length - 1];
  const { ref: scrollRef, onScroll, scrollToBottom } = useStickToBottom(
    `${chat.messages.length}:${lastMessage?.parts?.length ?? 0}:${lastPart?.text?.length ?? 0}:${lastPart?.running ? 1 : 0}`,
    { enabled: chat.messages.length > 0 },
  );

  useEffect(() => {
    composerRef.current?.focus();
  }, []);

  const openFull = useCallback(() => {
    const id = chat.conversation?.id || conversationId;
    onClose();
    navigate(id ? `/recruiter/copilot/${id}` : '/recruiter/copilot');
  }, [chat.conversation?.id, conversationId, navigate, onClose]);

  const send = useCallback(
    async (payload) => {
      scrollToBottom('auto');
      await chat.send(payload);
    },
    [chat, scrollToBottom],
  );

  const handledPromptId = useRef(null);
  useEffect(() => {
    if (!pendingPrompt || handledPromptId.current === pendingPrompt.id || !chat.ready) return;
    handledPromptId.current = pendingPrompt.id;
    onPromptHandled?.();
    if (chat.isStreaming) composerRef.current?.insert(pendingPrompt.text);
    else send({ text: pendingPrompt.text });
  }, [pendingPrompt, chat.ready, chat.isStreaming, send, onPromptHandled]);

  const empty = chat.messages.length === 0 && chat.status !== 'loading';
  const suggestions = pageContext?.suggestions || [];

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-[18px] border border-border-subtle bg-surface shadow-[0_30px_80px_-30px_rgba(15,23,42,0.45)]">
      <div aria-hidden className="copilot-ambient" style={{ height: 260 }} />
      <header className="relative flex h-[54px] shrink-0 items-center gap-[8px] px-[14px]">
        <CopilotMark size={22} active={chat.isStreaming} />
        <span className="text-[14px] font-semibold text-text-primary">Copilot</span>
        {pageContext && (
          <span className="ml-[2px] truncate rounded-full bg-[color-mix(in_srgb,var(--color-surface)_75%,transparent)] px-[8px] py-[2px] text-[11.5px] font-medium text-text-secondary ring-1 ring-border-subtle">
            {pageContext.label}
          </span>
        )}
        <div className="ml-auto flex items-center gap-[2px]">
          {!empty && (
            <button type="button" onClick={onNewChat} aria-label="New chat" title="New chat" className={headerButton}>
              <Plus className="h-[16px] w-[16px]" strokeWidth={2} />
            </button>
          )}
          <button type="button" onClick={openFull} aria-label="Open in full view" title="Open in full view" className={headerButton}>
            <Maximize2 className="h-[15px] w-[15px]" strokeWidth={2} />
          </button>
          <button type="button" onClick={onClose} aria-label="Close" title="Close (Esc)" className={headerButton}>
            <X className="h-[16px] w-[16px]" strokeWidth={2} />
          </button>
        </div>
      </header>

      <div ref={scrollRef} onScroll={onScroll} className={cn('relative min-h-0 flex-1 overflow-y-auto px-[18px]', !empty && 'copilot-scroll-fade')}>
        {empty ? (
          <div className="flex min-h-full flex-col justify-end pb-[12px] pt-[24px]">
            <p className="text-[15px] font-medium text-text-primary">
              {pageContext?.kind === 'page' || !pageContext ? 'What do you need?' : `Ask about ${pageContext.label.toLowerCase()}`}
            </p>
            <p className="mt-[2px] text-[13px] text-text-secondary">I can see which page you’re on. You approve every change.</p>
            {suggestions.length > 0 && (
              <div className="mt-[14px] flex flex-col">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send({ text: suggestion })}
                    className="-mx-[8px] cursor-pointer rounded-[10px] px-[8px] py-[8px] text-left text-[13.5px] text-text-primary transition-colors hover:bg-surface-muted"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="pb-[16px] pt-[4px]">
            <MessageList
              chat={{ ...chat, setFocus: openFull }}
              onSuggestion={(text) => send({ text })}
              onOpenUpload={openFull}
            />
          </div>
        )}
      </div>

      <div className="relative shrink-0 px-[14px] pb-[14px] pt-[4px]">
        <Composer
          ref={composerRef}
          attachments={attachments}
          busy={chat.isStreaming}
          onSend={send}
          onStop={chat.stop}
          placeholder={pageContext && pageContext.kind !== 'page' ? `Ask about ${pageContext.label.toLowerCase()}…` : 'Ask Copilot…'}
        />
      </div>
    </div>
  );
}
