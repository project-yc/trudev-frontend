import { FileSpreadsheet, FileText } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { ToolIcon } from '../components/ToolIcon';
import { EmptyHint, List, PanelSection } from './primitives';

function attachmentsIn(messages) {
  const seen = new Map();
  messages.forEach((message) =>
    message.parts.forEach((part) => {
      if (part.type === 'attachment') seen.set(part.upload.id, part.upload);
    }),
  );
  return [...seen.values()];
}

function ActionRow({ action, onFocus }) {
  return (
    <button
      type="button"
      onClick={() => onFocus({ type: 'action', id: action.id })}
      className="flex w-full cursor-pointer items-center gap-[10px] py-[10px] text-left"
    >
      <ToolIcon name={action.tool} className="h-[15px] w-[15px] shrink-0 text-text-faint" strokeWidth={2} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-text-primary">{action.title}</span>
        {action.result?.summary && <span className="block truncate text-[11.5px] text-text-secondary">{action.result.summary}</span>}
      </span>
      <StatusBadge status={action.status} className="shrink-0" />
    </button>
  );
}

/**
 * What happened in this conversation: approvals still waiting, decisions
 * taken, and files the recruiter attached — the panel's home when nothing
 * specific is open.
 */
export function SessionView({ actions, messages, onFocus, onOpenUpload }) {
  const list = Object.values(actions).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const pending = list.filter((action) => action.status === 'proposed');
  const decided = list.filter((action) => action.status !== 'proposed');
  const files = attachmentsIn(messages);

  if (!list.length && !files.length) {
    return <EmptyHint>Approvals, decisions and files from this conversation will collect here.</EmptyHint>;
  }

  return (
    <div className="flex flex-col gap-[22px]">
      {pending.length > 0 && (
        <PanelSection title={`Waiting for you · ${pending.length}`}>
          <List>{pending.map((action) => <ActionRow key={action.id} action={action} onFocus={onFocus} />)}</List>
        </PanelSection>
      )}
      {decided.length > 0 && (
        <PanelSection title="Decided">
          <List>{decided.map((action) => <ActionRow key={action.id} action={action} onFocus={onFocus} />)}</List>
        </PanelSection>
      )}
      {files.length > 0 && (
        <PanelSection title="Files">
          <List>
            {files.map((file) => {
              const Icon = file.kind === 'roster' ? FileSpreadsheet : FileText;
              return (
                <button key={file.id} type="button" onClick={() => onOpenUpload(file)} className="flex w-full cursor-pointer items-center gap-[10px] py-[10px] text-left">
                  <Icon className="h-[15px] w-[15px] shrink-0 text-text-faint" strokeWidth={2} />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-text-primary">{file.filename}</span>
                </button>
              );
            })}
          </List>
        </PanelSection>
      )}
    </div>
  );
}
