import { useMemo } from 'react';
import { matchPath, useLocation } from 'react-router-dom';

/**
 * Which recruiter page the ⌘K quick ask was opened from. Only `kind` and
 * `id` go to the server, which looks the item up inside the recruiter's org;
 * `label` and `suggestions` are for the drawer itself.
 */
const ROUTES = [
  {
    pattern: '/recruiter/assessments/:id/edit',
    build: ({ id }) => ({ kind: 'assessment', id, label: 'This assessment', suggestions: ASSESSMENT }),
  },
  { pattern: '/recruiter/assessments/new', build: () => page('assessments', 'Assessments') },
  {
    pattern: '/recruiter/assessments/:id',
    build: ({ id }) => ({ kind: 'assessment', id, label: 'This assessment', suggestions: ASSESSMENT }),
  },
  {
    pattern: '/recruiter/reports/:assessmentInstanceId',
    build: ({ assessmentInstanceId }) => ({
      kind: 'candidate',
      id: assessmentInstanceId,
      label: 'This candidate',
      suggestions: CANDIDATE,
    }),
  },
  { pattern: '/recruiter/dashboard', build: () => page('dashboard', 'Dashboard') },
  { pattern: '/recruiter/assessments', build: () => page('assessments', 'Assessments') },
  { pattern: '/recruiter/candidates', build: () => page('candidates', 'Candidates') },
  { pattern: '/recruiter/pipeline', build: () => page('pipeline', 'Pipeline') },
  { pattern: '/recruiter/reports', build: () => page('reports', 'Reviews') },
  { pattern: '/recruiter/templates', build: () => page('templates', 'Templates') },
  { pattern: '/recruiter/task-library', build: () => page('task-library', 'Task library') },
  { pattern: '/recruiter/invite/candidates', build: () => page('invite', 'Invite') },
  { pattern: '/recruiter/settings', build: () => page('settings', 'Settings') },
];

const ASSESSMENT = [
  'How is this assessment performing?',
  'Invite candidates to this assessment',
  'Who are the top scorers here?',
];
const CANDIDATE = [
  'Summarise how this candidate did',
  'Shortlist this candidate',
  'How do they compare with the others on this assessment?',
];
const PAGE_SUGGESTIONS = {
  dashboard: ['What needs my attention today?', 'Which assessments are ending soon?'],
  assessments: ['Which drafts are ready to publish?', 'Build an assessment for a new role'],
  candidates: ['Who hasn’t started their assessment yet?', 'Show my top candidates this week'],
  pipeline: ['Who should I move forward?', 'Summarise the new submissions'],
  reports: ['Which reviews are waiting on me?', 'Who scored highest this week?'],
  templates: ['Create a template from a job description', 'Which template fits a senior backend role?'],
  'task-library': ['Find questions on SQL performance', 'Find a hands-on Python task'],
  invite: ['Invite the people in a spreadsheet', 'Remind people who haven’t started'],
  settings: ['What can you do for me?'],
};

function page(id, label) {
  return { kind: 'page', id, label, suggestions: PAGE_SUGGESTIONS[id] || [] };
}

export function pageContextFor(pathname) {
  for (const route of ROUTES) {
    const match = matchPath({ path: route.pattern, end: true }, pathname);
    if (match) return route.build(match.params);
  }
  return null;
}

export function usePageContext() {
  const { pathname } = useLocation();
  return useMemo(() => pageContextFor(pathname), [pathname]);
}
