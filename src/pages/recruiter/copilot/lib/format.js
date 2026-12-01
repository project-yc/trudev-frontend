export const formatTime = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('') || '·';

export const firstName = (name = '') => name.trim().split(/\s+/)[0] || '';

export const greeting = (date = new Date()) => {
  const hour = date.getHours();
  if (hour < 5) return 'Good evening';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

export const stageLabel = (stage) =>
  ({
    new: 'New',
    reviewing: 'Reviewing',
    shortlisted: 'Shortlisted',
    sent_to_hm: 'With hiring manager',
    hired: 'Hired',
    rejected: 'Rejected',
  })[stage] || (stage ? String(stage).replace(/_/g, ' ') : '—');

export const currentUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}');
  } catch {
    return {};
  }
};
