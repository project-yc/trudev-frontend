/**
 * Short facts for an action's approval card, derived from its server preview.
 * Pure: the card renders these; the panel renders the full preview.
 */
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export function actionFacts(preview = {}) {
  switch (preview.type) {
    case 'invite':
      return [
        plural(preview.recipients?.length || 0, 'recipient'),
        preview.assessment?.name,
        preview.publish_first ? 'Publishes first' : null,
        preview.skipped?.length ? `${preview.skipped.length} already invited` : null,
      ];
    case 'assessment_draft':
    case 'template_draft':
      return [
        plural(preview.totals?.items || 0, 'question'),
        plural(preview.totals?.sections || 0, 'section'),
        preview.duration_minutes ? `${preview.duration_minutes} min` : null,
      ];
    case 'template_instantiation':
      return [preview.template?.name, plural(preview.item_count || 0, 'question')];
    case 'publish':
      return [preview.assessment?.name, 'Questions lock on publish'];
    case 'resend':
      return [plural(preview.recipients?.length || 0, 'candidate'), `${preview.expires_in_hours}h links`];
    case 'stage_change':
      return [plural(preview.changes?.length || 0, 'candidate'), `→ ${String(preview.stage || '').replace(/_/g, ' ')}`];
    default:
      return [];
  }
}

export const STATUS_META = {
  proposed: { label: 'Needs your approval', tone: 'amber' },
  executing: { label: 'Running…', tone: 'amber' },
  executed: { label: 'Done', tone: 'green' },
  failed: { label: 'Failed', tone: 'red' },
  cancelled: { label: 'Declined', tone: 'slate' },
  expired: { label: 'Expired', tone: 'slate' },
};
