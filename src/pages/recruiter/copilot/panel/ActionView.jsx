import { ArrowRight, CalendarClock, Check } from 'lucide-react';
import { cn } from '../../../../lib/utils';
import { ActionCard } from '../components/ActionCard';
import { stageLabel } from '../lib/format';
import { EmptyHint, List, Meta, PanelSection, Row, Tags } from './primitives';
import { Outline } from './ResultViews';

const SENIORITY = {
  new_grad: 'Early career', junior: 'Junior', mid: 'Mid', senior: 'Senior', staff: 'Staff', principal: 'Principal',
};

function People({ people, title = 'Recipients' }) {
  return (
    <PanelSection title={`${title} · ${people.length}`}>
      <List className="max-h-[320px] overflow-y-auto pr-[2px]">
        {people.map((person, index) => (
          <Row key={person.email} index={index} className="py-[8px]">
            <span className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-surface-muted text-[11px] font-semibold uppercase text-text-secondary">
              {(person.name || person.email).slice(0, 1)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-text-primary">{person.name || person.email}</p>
              {person.name && <p className="truncate text-[11.5px] text-text-secondary">{person.email}</p>}
            </div>
            {person.assessment_name && <span className="max-w-[120px] truncate text-[11.5px] text-text-faint">{person.assessment_name}</span>}
          </Row>
        ))}
      </List>
    </PanelSection>
  );
}

function Skipped({ items }) {
  if (!items?.length) return null;
  return (
    <PanelSection title={`Skipped · ${items.length}`}>
      <ul className="space-y-[4px] text-[12.5px] text-text-secondary">
        {items.slice(0, 6).map((item) => (
          <li key={item.email} className="truncate">
            <span className="text-text-primary">{item.email}</span> — {item.reason}
          </li>
        ))}
        {items.length > 6 && <li>and {items.length - 6} more</li>}
      </ul>
    </PanelSection>
  );
}

/** Estimated question time against the assessment duration. */
function TimeBudget({ estimated, duration }) {
  if (!duration) return null;
  const over = estimated > duration;
  return (
    <div>
      <div className="flex items-center justify-between text-[12px]">
        <span className="text-text-faint">Estimated time</span>
        <span className={cn('font-semibold', over ? 'text-error' : 'text-text-primary')}>
          ~{estimated} of {duration} min
        </span>
      </div>
      <div className="mt-[6px] h-[5px] overflow-hidden rounded-full bg-surface-muted">
        <div className={cn('h-full rounded-full', over ? 'bg-error' : 'bg-brand')} style={{ width: `${Math.min(estimated / duration, 1) * 100}%` }} />
      </div>
    </div>
  );
}

function PreviewBody({ preview }) {
  switch (preview.type) {
    case 'invite':
      return (
        <>
          <Meta items={[preview.assessment?.name, preview.publish_first && 'publishes the draft first', preview.source?.filename && `from ${preview.source.filename}`]} />
          <p className="flex items-center gap-[6px] text-[12.5px] text-text-secondary">
            <CalendarClock className="h-[14px] w-[14px] text-text-faint" />
            Links valid until {new Date(preview.expires_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
          <People people={preview.recipients || []} />
          <Skipped items={preview.skipped} />
        </>
      );
    case 'assessment_draft':
    case 'template_draft':
      return (
        <>
          {preview.summary && <p className="text-[14px] leading-[21px] text-text-primary">{preview.summary}</p>}
          <Meta
            items={[
              preview.config?.role || preview.target_role,
              SENIORITY[preview.config?.seniority || preview.seniority],
              preview.config?.domain || preview.domain,
              preview.config?.ai_level && `AI: ${preview.config.ai_level.replace(/_/g, ' ')}`,
            ]}
          />
          <Tags items={preview.skills} />
          <TimeBudget estimated={preview.totals?.estimated_minutes || 0} duration={preview.duration_minutes} />
          <PanelSection title="Outline">
            <Outline sections={(preview.sections || []).map((section) => ({ ...section, items: section.items.map((item) => ({ ...item, item_id: item.id })) }))} />
          </PanelSection>
        </>
      );
    case 'template_instantiation':
      return (
        <>
          <Meta items={[preview.template?.name, `${preview.item_count} questions`, preview.overrides?.duration_minutes && `${preview.overrides.duration_minutes} min`]} />
          <PanelSection title="Outline">
            <Outline sections={preview.outline || []} />
          </PanelSection>
        </>
      );
    case 'publish':
      return (
        <>
          <ul className="space-y-[5px]">
            {(preview.checks || []).map((check) => (
              <li key={check} className="flex items-center gap-[7px] text-[13px] text-text-primary">
                <Check className="h-[14px] w-[14px] text-success" strokeWidth={2.6} /> {check}
              </li>
            ))}
          </ul>
          <PanelSection title="Outline">
            <Outline sections={preview.sections || []} />
          </PanelSection>
        </>
      );
    case 'resend':
      return (
        <>
          <People people={preview.recipients || []} />
          <Skipped items={preview.skipped} />
        </>
      );
    case 'stage_change':
      return (
        <>
          <PanelSection title={`Candidates · ${(preview.changes || []).length}`}>
            <List>
              {(preview.changes || []).map((change, index) => (
                <Row key={change.id} index={index}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-text-primary">{change.name}</p>
                    <p className="truncate text-[11.5px] text-text-faint">{change.assessment_name}</p>
                  </div>
                  <span className="text-[11.5px] text-text-secondary">{stageLabel(change.from_stage)}</span>
                  <ArrowRight className="h-[12px] w-[12px] text-text-faint" />
                  <span className="text-[11.5px] font-semibold text-brand-deep">{stageLabel(change.to_stage)}</span>
                </Row>
              ))}
            </List>
          </PanelSection>
          {preview.note && <p className="text-[12.5px] text-text-secondary">Note: {preview.note}</p>}
        </>
      );
    default:
      return <EmptyHint>No preview available.</EmptyHint>;
  }
}

/** Everything about one proposed action, with the same Approve/Decline as the chat card. */
export function ActionView({ action, onApprove, onReject }) {
  if (!action) return <EmptyHint>This action is no longer available.</EmptyHint>;
  return (
    <div className="flex flex-col gap-[18px]">
      {/* The chat copy of this card celebrates; this one stays quiet. */}
      <ActionCard action={action} onApprove={onApprove} onReject={onReject} celebrateOnSuccess={false} />
      <PreviewBody preview={action.preview || {}} />
    </div>
  );
}
