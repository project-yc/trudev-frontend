/**
 * Rich views of read-tool results for the side panel. Each takes the tool's
 * `card` (see the backend presenters) and renders it; none of them fetch —
 * the data arrived with the tool result. The panel header carries the title.
 */
import { CheckCircle2, CircleAlert, Clock } from 'lucide-react';
import { cn } from '../../../../lib/utils';
import { stageLabel } from '../lib/format';
import { EmptyHint, List, Meta, PanelSection, Row, ScoreBar, StatRow, Tags, TypeBadge } from './primitives';

export function ItemRow({ item, index }) {
  return (
    <Row index={index} className="items-start">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-[6px]">
          <TypeBadge type={item.type} label={item.type_label} />
          <p className="truncate text-[13.5px] font-medium text-text-primary">{item.title}</p>
        </div>
        {item.snippet && <p className="mt-[3px] line-clamp-2 text-[12.5px] leading-[18px] text-text-secondary">{item.snippet}</p>}
        <p className="mt-[3px] text-[11.5px] text-text-faint">
          {[item.difficulty, item.seniority_label, item.language, item.source].filter(Boolean).join(' · ')}
        </p>
      </div>
      {item.minutes ? (
        <span className="flex shrink-0 items-center gap-[3px] text-[11.5px] text-text-faint">
          <Clock className="h-[12px] w-[12px]" /> {item.minutes}m
        </span>
      ) : null}
    </Row>
  );
}

export function LibraryView({ card }) {
  return (
    <PanelSection title={`${card.total} match${card.total === 1 ? '' : 'es'}`}>
      {card.items.length ? <List>{card.items.map((item, index) => <ItemRow key={item.id} item={item} index={index} />)}</List> : <EmptyHint>No matching questions.</EmptyHint>}
    </PanelSection>
  );
}

export function TemplateListView({ card }) {
  return (
    <PanelSection title={`${card.total} found`}>
      {card.templates.length ? (
        <List>
          {card.templates.map((template, index) => (
            <Row key={template.id} index={index} className="items-start">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-text-primary">{template.name}</p>
                {template.summary && <p className="mt-[2px] line-clamp-2 text-[12.5px] text-text-secondary">{template.summary}</p>}
                <p className="mt-[3px] text-[11.5px] text-text-faint">
                  {[template.seniority_label, template.domain_label, `${template.duration_minutes} min`, template.item_count != null && `${template.item_count} questions`, template.owner].filter(Boolean).join(' · ')}
                </p>
              </div>
            </Row>
          ))}
        </List>
      ) : (
        <EmptyHint>No templates match.</EmptyHint>
      )}
    </PanelSection>
  );
}

/** Sections and their questions — the shape of an assessment or template. */
export function Outline({ sections }) {
  return (
    <div className="flex flex-col gap-[16px]">
      {sections.map((section, sIndex) => (
        <div key={`${section.section || section.name}-${sIndex}`}>
          <div className="mb-[4px] flex items-baseline justify-between gap-2">
            <p className="text-[13px] font-semibold text-text-primary">{section.section || section.name}</p>
            <span className="text-[11.5px] text-text-faint">
              {(section.items || []).length} question{(section.items || []).length === 1 ? '' : 's'}
              {section.timer_minutes ? ` · ${section.timer_minutes} min` : ''}
            </span>
          </div>
          <List>
            {(section.items || []).map((item, index) => (
              <div key={`${item.item_id || item.id}-${index}`} className="flex items-center gap-[8px] py-[7px]">
                <TypeBadge type={item.type} label={item.type_label || item.type} />
                <span className="min-w-0 flex-1 truncate text-[12.5px] text-text-secondary">{item.title}</span>
                {item.minutes ? <span className="shrink-0 text-[11px] text-text-faint">{item.minutes}m</span> : null}
              </div>
            ))}
          </List>
        </div>
      ))}
    </div>
  );
}

export function TemplateDetailView({ card }) {
  const { template, preview } = card;
  const sections = preview.sections.map((section) => ({
    name: section.name,
    timer_minutes: section.timer_minutes,
    items: section.items.map((item) => ({ id: item.assessment_item_id, title: item.title, type: item.content_type, minutes: item.estimated_time_minutes })),
  }));
  return (
    <div className="flex flex-col gap-[18px]">
      {template.summary && <p className="text-[14px] leading-[21px] text-text-primary">{template.summary}</p>}
      <Meta items={[template.seniority_label, template.domain_label, `${template.duration_minutes} min`, `${preview.item_count} questions`, template.owner]} />
      <Tags items={template.skills} />
      <PanelSection title="Outline">
        <Outline sections={sections} />
      </PanelSection>
    </div>
  );
}

export function AssessmentListView({ card }) {
  return (
    <PanelSection title={`${card.total} total`}>
      {card.assessments.length ? (
        <List>
          {card.assessments.map((assessment, index) => (
            <Row key={assessment.id} index={index}>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-text-primary">{assessment.name}</p>
                <p className="text-[12px] text-text-secondary">
                  {assessment.invited ?? 0} invited · {assessment.submitted ?? 0} submitted
                  {assessment.completion_rate != null && ` · ${assessment.completion_rate}% complete`}
                </p>
              </div>
              <span className={cn('rounded-full px-[8px] py-[2px] text-[11px] font-semibold', assessment.status_label === 'Active' ? 'bg-success-bg text-success' : 'bg-surface-muted text-text-secondary')}>
                {assessment.status_label}
              </span>
            </Row>
          ))}
        </List>
      ) : (
        <EmptyHint>No assessments yet.</EmptyHint>
      )}
    </PanelSection>
  );
}

const FUNNEL = [
  ['Invited', 'var(--color-border-strong)'],
  ['In Progress', 'color-mix(in srgb, var(--color-brand) 60%, white)'],
  ['Submitted', 'var(--color-success)'],
  ['Expired', 'var(--color-border)'],
];

export function AssessmentDetailView({ card }) {
  const { assessment, funnel, readiness, sections } = card;
  const total = FUNNEL.reduce((sum, [key]) => sum + (funnel[key] || 0), 0);
  const blocker = readiness.publish_blocker || readiness.invite_blocker;
  return (
    <div className="flex flex-col gap-[18px]">
      <Meta items={[assessment.status_label, assessment.role, assessment.seniority, `${assessment.duration_minutes} min`]} />
      <PanelSection title={`Candidates · ${total}`}>
        <div className="flex h-[6px] overflow-hidden rounded-full bg-surface-muted">
          {total > 0 && FUNNEL.map(([key, color]) => <div key={key} style={{ width: `${((funnel[key] || 0) / total) * 100}%`, backgroundColor: color }} />)}
        </div>
        <div className="grid grid-cols-4 gap-[4px]">
          {FUNNEL.map(([key, color]) => (
            <div key={key}>
              <p className="flex items-center gap-[5px] text-[11px] text-text-faint">
                <span className="h-[6px] w-[6px] rounded-full" style={{ backgroundColor: color }} />
                {key}
              </p>
              <p className="text-[15px] font-semibold text-text-primary">{funnel[key] || 0}</p>
            </div>
          ))}
        </div>
      </PanelSection>
      <p className={cn('flex items-start gap-[7px] text-[13px] leading-[19px]', blocker ? 'text-brand-deep' : 'text-success')}>
        {blocker ? <CircleAlert className="mt-[2px] h-[14px] w-[14px] shrink-0" /> : <CheckCircle2 className="mt-[2px] h-[14px] w-[14px] shrink-0" />}
        {blocker || (readiness.can_invite ? 'Live and accepting invites.' : 'Ready to publish.')}
      </p>
      <PanelSection title="Outline">
        <Outline sections={sections} />
      </PanelSection>
    </div>
  );
}

export function CandidateListView({ card }) {
  const { stats, candidates } = card;
  return (
    <div className="flex flex-col gap-[18px]">
      <StatRow items={[{ label: 'Candidates', value: stats.total }, { label: 'Average', value: stats.average_score }, { label: 'Top score', value: stats.top_score, tone: 'text-success' }]} />
      {stats.truncated && <p className="text-[12px] text-text-faint">Ranked across the most recent candidates only.</p>}
      <PanelSection title={stats.scored ? 'Ranked by score' : 'Candidates'}>
        {candidates.length ? (
          <List>
            {candidates.map((candidate, index) => (
              <Row key={candidate.id} index={index}>
                <span className="w-[18px] shrink-0 text-right text-[12px] font-semibold tabular-nums text-text-faint">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium text-text-primary">{candidate.name}</p>
                  <p className="truncate text-[11.5px] text-text-faint">
                    {candidate.status} · {stageLabel(candidate.stage)}
                  </p>
                </div>
                <ScoreBar score={candidate.score} />
              </Row>
            ))}
          </List>
        ) : (
          <EmptyHint>No candidates match.</EmptyHint>
        )}
      </PanelSection>
    </div>
  );
}

const ROSTER_STATUS = {
  valid: 'text-success',
  invalid: 'text-error',
  duplicate: 'text-brand-deep',
};

export function RosterView({ card }) {
  const { summary, entries = [] } = card;
  return (
    <div className="flex flex-col gap-[18px]">
      <StatRow
        items={[
          { label: 'Valid', value: summary.valid ?? 0, tone: 'text-success' },
          { label: 'Invalid', value: summary.invalid ?? 0, tone: summary.invalid ? 'text-error' : undefined },
          { label: 'Duplicates', value: summary.duplicate ?? 0 },
        ]}
      />
      <p className="text-[12.5px] text-text-secondary">
        Emails from “{summary.email_column}”{summary.name_columns?.length ? `, names from “${summary.name_columns.join(' + ')}”` : ''}.
      </p>
      <PanelSection title={`Rows · ${entries.length}`}>
        <List>
          {entries.slice(0, 100).map((entry) => (
            <div key={entry.row} className="flex items-center gap-[10px] py-[8px]">
              <span className="w-[22px] shrink-0 text-right text-[11.5px] tabular-nums text-text-faint">{entry.row}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-text-primary">{entry.name || '—'}</p>
                <p className="truncate text-[11.5px] text-text-secondary">{entry.email || '(empty)'}</p>
              </div>
              <span title={entry.reason} className={cn('text-[11.5px] font-semibold capitalize', ROSTER_STATUS[entry.status])}>{entry.status}</span>
            </div>
          ))}
        </List>
      </PanelSection>
    </div>
  );
}

export function DocumentView({ card }) {
  return (
    <p className="whitespace-pre-wrap text-[13.5px] leading-[21px] text-text-secondary">
      {card.summary?.preview}
      {card.summary?.characters > (card.summary?.preview || '').length ? '…' : ''}
    </p>
  );
}
