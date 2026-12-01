import { useCallback, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { getUpload } from '../../../api/recruiter/copilot';
import { ChatHeader } from './components/ChatHeader';
import { Composer } from './components/Composer';
import { DropOverlay } from './components/DropOverlay';
import { EmptyState } from './components/EmptyState';
import { MessageList } from './components/MessageList';
import { useAttachments } from './hooks/useAttachments';
import { useCopilotChat } from './hooks/useCopilotChat';
import { useCopilotShortcuts } from './hooks/useCopilotShortcuts';
import { useConversationHistory, useCopilotOverview } from './hooks/useCopilotData';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useStickToBottom } from './hooks/useStickToBottom';
import { EASE } from './lib/ui';
import { ContextPanel } from './panel/ContextPanel';

const PANEL_WIDTH = 440;

/**
 * /recruiter/copilot[/:conversationId] — the agentic recruiter assistant.
 *
 * The conversation owns the page. The side panel is contextual: it slides in
 * for an approval that needs a decision, or for whatever the recruiter opens
 * (a result, a file, the session), and closes out of the way otherwise.
 */
export default function CopilotPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const wide = useMediaQuery('(min-width: 1180px)');
  const composerRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const onConversationCreated = useCallback(
    (id) => navigate(`/recruiter/copilot/${id}`, { replace: true }),
    [navigate],
  );
  const chat = useCopilotChat({ conversationId, onConversationCreated });
  const attachments = useAttachments({ conversationId });
  const { overview, configured, refresh: refreshOverview } = useCopilotOverview();
  const history = useConversationHistory();

  // Changes whenever visible content grows, so the list follows the stream.
  const lastMessage = chat.messages[chat.messages.length - 1];
  const lastPart = lastMessage?.parts?.[lastMessage.parts.length - 1];
  const { ref: scrollRef, onScroll, scrollToBottom } = useStickToBottom(
    `${chat.messages.length}:${lastMessage?.parts?.length ?? 0}:${lastPart?.text?.length ?? 0}:${lastPart?.running ? 1 : 0}`,
    { enabled: chat.messages.length > 0 },
  );

  const insertPrompt = useCallback((prompt) => composerRef.current?.insert(prompt), []);
  const send = useCallback(
    async (payload) => {
      scrollToBottom('auto');
      await chat.send(payload);
      refreshOverview();
    },
    [chat, scrollToBottom, refreshOverview],
  );
  const decide = useCallback(
    (approve) => async (id) => {
      const action = await (approve ? chat.approve(id) : chat.reject(id));
      if (action?.status === 'executed') refreshOverview();
      return action;
    },
    [chat, refreshOverview],
  );
  const openUpload = useCallback(
    async (upload) => {
      try {
        const full = await getUpload(upload.id);
        const card =
          full.kind === 'roster'
            ? { type: 'roster', upload_id: full.id, filename: full.filename, summary: full.summary, entries: full.entries }
            : { type: 'document', upload_id: full.id, filename: full.filename, summary: full.summary };
        chat.setFocus({ type: 'upload', id: full.id, card });
      } catch {
        /* the file is gone; nothing to open */
      }
    },
    [chat],
  );

  useCopilotShortcuts({
    onFocusComposer: useCallback(() => composerRef.current?.focus(), []),
    onEscape: chat.closePanel,
  });

  const empty = chat.messages.length === 0 && chat.status !== 'loading';
  const pendingCount = Object.values(chat.actions).filter((action) => action.status === 'proposed').length;
  const title = chat.conversation?.title || (empty ? 'Copilot' : 'New conversation');

  const composer = (
    <Composer
      ref={composerRef}
      attachments={attachments}
      busy={chat.isStreaming}
      disabled={!configured}
      onSend={send}
      onStop={chat.stop}
      autoFocus={empty}
    />
  );

  const panel = (
    <ContextPanel
      state={chat}
      onApprove={decide(true)}
      onReject={decide(false)}
      onFocus={chat.setFocus}
      onShowSession={chat.showSession}
      onOpenUpload={openUpload}
      onClose={chat.closePanel}
    />
  );

  return (
    <div className="flex h-full min-h-0 bg-page p-3">
      <section
        className="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-[14px] border border-border-subtle bg-surface"
        onDragEnter={(event) => {
          if (event.dataTransfer?.types?.includes('Files')) setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (configured) attachments.add(event.dataTransfer.files);
        }}
      >
        <div aria-hidden className="copilot-ambient" />
        <ChatHeader
          title={title}
          history={history}
          activeId={chat.conversation?.id}
          onOpenConversation={(id) => navigate(`/recruiter/copilot/${id}`)}
          onNewChat={() => {
            chat.stop();
            navigate('/recruiter/copilot');
          }}
          showPanelToggle={!empty || pendingCount > 0}
          panelOpen={chat.panelOpen}
          pendingCount={pendingCount}
          onTogglePanel={chat.panelOpen ? chat.closePanel : chat.openPanel}
        />

        {!configured && (
          <p className="relative mx-auto mb-2 flex w-full max-w-[760px] items-center gap-2 rounded-[10px] bg-warning-bg px-3 py-2 text-[12.5px] text-warning">
            <AlertTriangle className="h-[14px] w-[14px]" /> The copilot isn’t configured on this server yet (missing ANTHROPIC_API_KEY).
          </p>
        )}

        <div ref={scrollRef} onScroll={onScroll} className={`relative min-h-0 flex-1 overflow-y-auto px-[24px] ${empty ? '' : 'copilot-scroll-fade'}`}>
          {chat.status === 'loading' ? (
            <div className="grid h-full place-items-center text-[13px] text-text-secondary">
              <span className="flex items-center gap-2">
                <Loader2 className="h-[15px] w-[15px] animate-spin" /> Opening conversation…
              </span>
            </div>
          ) : empty ? (
            <EmptyState composer={composer} overview={overview} onAsk={(text) => send({ text })} onPick={insertPrompt} />
          ) : (
            <div className="mx-auto w-full max-w-[760px] pb-[24px] pt-[8px]">
              <MessageList chat={chat} onSuggestion={(text) => send({ text })} onOpenUpload={openUpload} />
            </div>
          )}
        </div>

        {!empty && <div className="relative mx-auto w-full max-w-[808px] px-[24px] pb-[18px] pt-[4px]">{composer}</div>}
        <DropOverlay visible={dragging} />
      </section>

      {wide ? (
        <AnimatePresence initial={false}>
          {chat.panelOpen && (
            <Motion.aside
              key="panel"
              aria-label="Side panel"
              className="min-h-0 shrink-0 overflow-hidden"
              initial={reduceMotion ? false : { width: 0, opacity: 0 }}
              animate={{ width: PANEL_WIDTH + 12, opacity: 1 }}
              exit={reduceMotion ? undefined : { width: 0, opacity: 0 }}
              transition={{ duration: 0.32, ease: EASE }}
            >
              <div className="h-full pl-[12px]" style={{ width: PANEL_WIDTH + 12 }}>
                {panel}
              </div>
            </Motion.aside>
          )}
        </AnimatePresence>
      ) : (
        <AnimatePresence>
          {chat.panelOpen && (
            <>
              <Motion.div
                key="scrim"
                className="fixed inset-0 z-40 bg-[#0f172a]/25"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={chat.closePanel}
              />
              <Motion.div
                key="sheet"
                className="fixed bottom-3 right-3 top-3 z-50 w-[min(440px,calc(100vw-24px))]"
                initial={reduceMotion ? false : { x: 40, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={reduceMotion ? undefined : { x: 40, opacity: 0 }}
                transition={{ duration: 0.28, ease: EASE }}
              >
                {panel}
              </Motion.div>
            </>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
