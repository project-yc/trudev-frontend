import {
  Activity,
  Copy,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  GitBranch,
  LayoutTemplate,
  Library,
  LifeBuoy,
  MailPlus,
  Rocket,
  Send,
  Users,
} from 'lucide-react';

/** Icon per copilot tool. Unknown tools fall back to a wrench. */
export const TOOL_ICONS = {
  get_workspace_overview: Activity,
  list_assessments: FileText,
  get_assessment: FileText,
  list_candidates: Users,
  search_question_library: Library,
  list_templates: LayoutTemplate,
  get_template: LayoutTemplate,
  read_upload: FileSpreadsheet,
  search_product_help: LifeBuoy,
  create_assessment: FilePlus2,
  create_assessment_from_template: Copy,
  publish_assessment: Rocket,
  invite_candidates: Send,
  resend_invites: MailPlus,
  update_candidate_stage: GitBranch,
  create_template: LayoutTemplate,
};


/** What the copilot can do, for the composer's Tools menu and the empty state. */
export const CAPABILITIES = [
  {
    icon: FilePlus2,
    title: 'Build an assessment from a JD',
    prompt: 'Build an assessment for this job description:\n\n',
  },
  {
    icon: LayoutTemplate,
    title: 'Create a reusable template',
    prompt: 'Create a reusable template for a ',
  },
  {
    icon: Send,
    title: 'Invite candidates from a spreadsheet',
    prompt: 'Invite the candidates in the attached file to ',
  },
  {
    icon: Users,
    title: 'Find my top candidates',
    prompt: 'Who are the top-scoring candidates across my live assessments?',
  },
  {
    icon: MailPlus,
    title: 'Nudge people who haven’t started',
    prompt: 'Which invited candidates haven’t started yet? Resend their invites.',
  },
  {
    icon: Activity,
    title: 'What needs my attention?',
    prompt: 'What needs my attention today?',
  },
];
