import { useState } from 'react';
import { History, Loader2, MessageSquare, PanelRight, Plus, Trash2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../../../../components/ui/popover';
import { cn } from '../../../../lib/utils';

function relative(iso) {
  if (!iso) return '';
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short' });
}

const iconButton =
  'relative grid h-[34px] w-[34px] cursor-pointer place-items-center rounded-[10px] text-text-secondary transition-colors hover:bg-[color-mix(in_srgb,var(--color-surface)_80%,transparent)] hover:text-text-primary';

function HistoryMenu({ history, activeId, onOpen }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) history.refresh();
      }}
    >
      <PopoverTrigger asChild>
        <button type="button" aria-label="Previous conversations" title="Previous conversations" className={iconButton}>
          <History className="h-[17px] w-[17px]" strokeWidth={1.9} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[320px] rounded-[14px] border border-border-default bg-surface p-[6px] shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]">
        <p className="px-[8px] pb-[4px] pt-[6px] text-[11px] font-semibold uppercase tracking-[0.06em] text-text-faint">Recent conversations</p>
        {history.loading && !history.conversations.length && (
          <p className="flex items-center gap-2 px-[8px] py-[10px] text-[13px] text-text-secondary">
            <Loader2 className="h-[14px] w-[14px] animate-spin" /> Loading…
          </p>
        )}
        {!history.loading && !history.conversations.length && (
          <p className="px-[8px] py-[10px] text-[13px] text-text-secondary">No conversations yet.</p>
        )}
        <div className="max-h-[320px] overflow-y-auto">
          {history.conversations.map((conversation) => (
            <div
              key={conversation.id}
              className={cn('group flex items-center gap-[8px] rounded-[9px] px-[8px] py-[7px] hover:bg-surface-muted', conversation.id === activeId && 'bg-brand-tint-light')}
            >
              <button
                type="button"
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-[9px] text-left"
                onClick={() => {
                  onOpen(conversation.id);
                  setOpen(false);
                }}
              >
                <MessageSquare className="h-[14px] w-[14px] shrink-0 text-text-faint" strokeWidth={1.9} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-text-primary">{conversation.title}</span>
                  <span className="block text-[11.5px] text-text-faint">
                    {relative(conversation.last_message_at)}
                    {conversation.pending_actions > 0 && (
                      <span className="ml-[6px] font-semibold text-brand-deep">· {conversation.pending_actions} awaiting approval</span>
                    )}
                  </span>
                </span>
              </button>
              <button
                type="button"
                aria-label={`Delete “${conversation.title}”`}
                onClick={() => history.remove(conversation.id)}
                className="grid h-[26px] w-[26px] cursor-pointer place-items-center rounded-[7px] text-text-faint opacity-0 transition-opacity hover:bg-surface hover:text-error group-hover:opacity-100 focus-visible:opacity-100"
              >
                <Trash2 className="h-[13px] w-[13px]" />
              </button>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * A slim bar over the ember wash: what this conversation is, and the three
 * things a recruiter reaches for — history, the side panel, a fresh chat.
 */
export function ChatHeader({ title, history, activeId, onOpenConversation, onNewChat, panelOpen, pendingCount, onTogglePanel, showPanelToggle }) {
  return (
    <header className="relative z-10 flex h-[60px] shrink-0 items-center justify-between gap-[12px] px-[20px]">
      <div className="flex min-w-0 items-center gap-[8px]">
        <h1 className="truncate text-[14.5px] font-semibold text-text-primary">{title}</h1>
      </div>
      <div className="flex shrink-0 items-center gap-[2px]">
        <HistoryMenu history={history} activeId={activeId} onOpen={onOpenConversation} />
        {showPanelToggle && (
          <button
            type="button"
            onClick={onTogglePanel}
            aria-pressed={panelOpen}
            aria-label={panelOpen ? 'Hide side panel' : 'Show side panel'}
            title={panelOpen ? 'Hide side panel' : 'Show side panel'}
            className={cn(iconButton, panelOpen && 'bg-[color-mix(in_srgb,var(--color-surface)_80%,transparent)] text-text-primary')}
          >
            <PanelRight className="h-[17px] w-[17px]" strokeWidth={1.9} />
            {pendingCount > 0 && (
              <span className="absolute -right-[3px] -top-[3px] grid h-[16px] min-w-[16px] place-items-center rounded-full bg-brand px-[4px] text-[10px] font-bold text-white ring-2 ring-surface">
                {pendingCount}
              </span>
            )}
          </button>
        )}
        <button
          type="button"
          onClick={onNewChat}
          className="ml-[6px] inline-flex h-[34px] cursor-pointer items-center gap-[6px] rounded-[10px] border border-border-default bg-[color-mix(in_srgb,var(--color-surface)_85%,transparent)] px-[12px] text-[13px] font-medium text-text-primary shadow-[0_1px_2px_rgba(15,23,42,0.05)] backdrop-blur transition-colors hover:bg-surface"
        >
          <Plus className="h-[15px] w-[15px]" strokeWidth={2.2} />
          New chat
        </button>
      </div>
    </header>
  );
}
