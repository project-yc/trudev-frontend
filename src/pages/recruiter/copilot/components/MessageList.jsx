import { latestSuggestions } from '../lib/chatReducer';
import { AssistantMessage, UserMessage } from './Messages';
import { SuggestionChips } from './SuggestionChips';

export function MessageList({ chat, onSuggestion, onOpenUpload }) {
  const suggestions = chat.isStreaming ? [] : latestSuggestions(chat.messages);
  return (
    <div role="log" aria-live="polite" aria-label="Conversation" className="flex flex-col gap-[28px]">
      {chat.messages.map((message) =>
        message.role === 'user' ? (
          <UserMessage key={message.id} message={message} onOpenUpload={onOpenUpload} />
        ) : (
          <AssistantMessage
            key={message.id}
            message={message}
            actions={chat.actions}
            focus={chat.focus}
            onFocus={chat.setFocus}
            onApprove={chat.approve}
            onReject={chat.reject}
          />
        ),
      )}
      <SuggestionChips suggestions={suggestions} onPick={onSuggestion} />
    </div>
  );
}
