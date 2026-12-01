import { AnimatePresence, motion as Motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, X } from 'lucide-react';
import { findToolPart } from '../lib/chatReducer';
import { EASE, HEADING_FONT } from '../lib/ui';
import { ActionView } from './ActionView';
import { OverviewView } from './OverviewView';
import {
  AssessmentDetailView,
  AssessmentListView,
  CandidateListView,
  DocumentView,
  LibraryView,
  RosterView,
  TemplateDetailView,
  TemplateListView,
} from './ResultViews';
import { SessionView } from './SessionView';

const CARD_VIEWS = {
  library_results: { title: () => 'Question library', View: LibraryView },
  template_list: { title: () => 'Templates', View: TemplateListView },
  template_detail: { title: (card) => card.template.name, View: TemplateDetailView },
  assessment_list: { title: () => 'Assessments', View: AssessmentListView },
  assessment_detail: { title: (card) => card.assessment.name, View: AssessmentDetailView },
  candidate_list: { title: (card) => (card.assessment ? card.assessment.name : 'Candidates'), View: CandidateListView },
  roster: { title: (card) => card.filename, View: RosterView },
  document: { title: (card) => card.filename, View: DocumentView },
  overview: { title: () => 'Hiring pulse', View: ({ card }) => <OverviewView overview={card} /> },
};

/** Resolve what the panel shows into `{ eyebrow, title, body }`. */
function resolveView({ focus, messages, actions, onApprove, onReject, onFocus, onOpenUpload }) {
  if (!focus) {
    return {
      eyebrow: 'This conversation',
      title: 'Session',
      body: <SessionView actions={actions} messages={messages} onFocus={onFocus} onOpenUpload={onOpenUpload} />,
    };
  }
  if (focus.type === 'action') {
    const action = actions[focus.id];
    return {
      eyebrow: action?.status === 'proposed' ? 'Review before approving' : 'Action',
      title: action?.title || 'Action',
      body: <ActionView action={action} onApprove={onApprove} onReject={onReject} />,
    };
  }
  const card = focus.type === 'upload' ? focus.card : findToolPart(messages, focus.id)?.result?.card;
  const entry = card && CARD_VIEWS[card.type];
  if (!entry) return { eyebrow: 'Result', title: 'Nothing to show', body: null };
  const { View } = entry;
  return {
    eyebrow: focus.type === 'upload' ? 'Attachment' : 'Result',
    title: entry.title(card),
    body: <View card={card} />,
  };
}

/**
 * The contextual side panel — an inspector, not a second dashboard. It opens
 * for something that needs a decision (an approval card) or that the recruiter
 * chose to look at (a result, a file, the session), and gets out of the way
 * otherwise so the conversation has the room.
 */
export function ContextPanel({ state, onApprove, onReject, onFocus, onShowSession, onOpenUpload, onClose }) {
  const reduceMotion = useReducedMotion();
  const view = resolveView({
    focus: state.focus,
    messages: state.messages,
    actions: state.actions,
    onApprove,
    onReject,
    onFocus,
    onOpenUpload,
  });
  const key = state.focus ? `${state.focus.type}:${state.focus.id}` : 'session';

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[14px] border border-border-subtle bg-surface shadow-[0_18px_48px_-28px_rgba(15,23,42,0.35)]">
      <header className="flex items-start gap-[8px] border-b border-border-subtle px-[20px] pb-[14px] pt-[16px]">
        {state.focus && (
          <button
            type="button"
            onClick={onShowSession}
            aria-label="Back to session"
            title="Back to session"
            className="-ml-[6px] mt-[1px] grid h-[30px] w-[30px] shrink-0 cursor-pointer place-items-center rounded-[9px] text-text-faint transition-colors hover:bg-surface-muted hover:text-text-primary"
          >
            <ChevronLeft className="h-[17px] w-[17px]" strokeWidth={2} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-text-faint">{view.eyebrow}</p>
          <h2 className={`${HEADING_FONT} mt-[2px] line-clamp-2 text-[17px] font-medium leading-[23px] text-text-primary`}>{view.title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          title="Close (Esc)"
          className="-mr-[6px] mt-[1px] grid h-[30px] w-[30px] shrink-0 cursor-pointer place-items-center rounded-[9px] text-text-faint transition-colors hover:bg-surface-muted hover:text-text-primary"
        >
          <X className="h-[17px] w-[17px]" strokeWidth={2} />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-[20px] py-[18px]">
        <AnimatePresence mode="wait" initial={false}>
          <Motion.div
            key={key}
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE }}
          >
            {view.body}
          </Motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
