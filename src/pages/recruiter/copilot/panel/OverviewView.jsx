import { AlarmClock, Inbox, TimerOff } from 'lucide-react';
import { stageLabel } from '../lib/format';
import { EmptyHint, List, PanelSection, Row, StatRow } from './primitives';

const REASON_ICONS = { submitted: Inbox, expiring: AlarmClock, stale: TimerOff };

/** The workspace snapshot the overview tool returns. */
export function OverviewView({ overview }) {
  if (!overview) return <EmptyHint>No snapshot available.</EmptyHint>;
  const { assessments = {}, candidates = {} } = overview;
  return (
    <div className="flex flex-col gap-[18px]">
      <StatRow
        items={[
          { label: 'Live', value: assessments.live },
          { label: 'To review', value: candidates.submitted, tone: 'text-brand-deep' },
          { label: 'Not started', value: candidates.awaiting_start },
        ]}
      />
      <PanelSection title={`Needs attention · ${overview.needs_action_total ?? 0}`}>
        {(overview.needs_action || []).length === 0 ? (
          <EmptyHint>All caught up — nothing is waiting on you.</EmptyHint>
        ) : (
          <List>
            {overview.needs_action.map((item, index) => {
              const Icon = REASON_ICONS[item.reason] || Inbox;
              return (
                <Row key={`${item.id}-${item.reason}`} index={index}>
                  <Icon className="h-[14px] w-[14px] shrink-0 text-text-faint" strokeWidth={2} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-text-primary">{item.name}</p>
                    <p className="truncate text-[11.5px] text-text-secondary">
                      {item.reason_label} · {item.assessment_name}
                    </p>
                  </div>
                  {item.stage && <span className="text-[11px] text-text-faint">{stageLabel(item.stage)}</span>}
                </Row>
              );
            })}
          </List>
        )}
      </PanelSection>
    </div>
  );
}
