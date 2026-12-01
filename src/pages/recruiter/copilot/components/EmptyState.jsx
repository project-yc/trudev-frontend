import { motion as Motion, useReducedMotion } from 'motion/react';
import { AlarmClock, ArrowRight, Hourglass, Inbox, Star } from 'lucide-react';
import { currentUser, firstName, greeting } from '../lib/format';
import { CAPABILITIES } from '../lib/tools';
import { EASE, HEADING_FONT } from '../lib/ui';
import { CopilotMark } from './CopilotMark';

const STARTERS = [CAPABILITIES[0], CAPABILITIES[2], CAPABILITIES[1]];

/** Live counts from the workspace, each a one-tap question for the copilot. */
function briefItems(overview) {
  if (!overview) return [];
  const { candidates = {}, assessments = {} } = overview;
  return [
    {
      icon: Inbox,
      value: candidates.submitted ?? 0,
      label: 'ready to review',
      prompt: 'Summarise the newest submissions and recommend who to shortlist.',
      accent: true,
    },
    {
      icon: Hourglass,
      value: candidates.awaiting_start ?? 0,
      label: 'haven’t started',
      prompt: 'Which invited candidates haven’t started yet? Prepare reminders for them.',
    },
    {
      icon: AlarmClock,
      value: assessments.ending_soon ?? 0,
      label: 'assessments ending soon',
      prompt: 'Which assessments are ending soon, and how many candidates still owe a submission?',
    },
    {
      icon: Star,
      value: candidates.shortlisted ?? 0,
      label: 'shortlisted',
      prompt: 'Show my shortlisted candidates with their scores.',
    },
  ];
}

/**
 * A new conversation: a greeting, the composer front and centre, and a short
 * briefing — what is waiting on the recruiter today — where every number is
 * a question the copilot can answer in one tap.
 */
export function EmptyState({ composer, overview, onAsk, onPick }) {
  const reduceMotion = useReducedMotion();
  const name = firstName(currentUser().name);
  const enter = (index) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, ease: EASE, delay: 0.05 + index * 0.06 },
        };
  const brief = briefItems(overview);

  return (
    <div className="mx-auto flex min-h-full w-full max-w-[720px] flex-col justify-center px-[4px] pb-[48px] pt-[24px]">
      <Motion.div {...enter(0)} className="mb-[18px]">
        <CopilotMark size={40} />
      </Motion.div>
      <Motion.h2
        {...enter(1)}
        className={`${HEADING_FONT} text-[30px] font-medium leading-[38px] tracking-[-0.5px] text-text-primary`}
      >
        {greeting()}
        {name ? `, ${name}` : ''}
      </Motion.h2>
      <Motion.p {...enter(2)} className="mt-[6px] text-[15px] leading-[23px] text-text-secondary">
        Ask me to build assessments, invite candidates or find who to move forward. Nothing changes until you approve it.
      </Motion.p>

      <Motion.div {...enter(3)} className="mt-[24px]">
        {composer}
      </Motion.div>

      {brief.length > 0 && (
        <Motion.section {...enter(4)} className="mt-[28px]" aria-label="Today">
          <p className="mb-[10px] text-[11.5px] font-semibold uppercase tracking-[0.07em] text-text-faint">Today</p>
          <div className="grid grid-cols-2 gap-[8px] md:grid-cols-4">
            {brief.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onAsk(item.prompt)}
                  className="group flex cursor-pointer flex-col items-start gap-[6px] rounded-[14px] border border-border-subtle bg-[color-mix(in_srgb,var(--color-surface)_80%,transparent)] px-[14px] py-[12px] text-left backdrop-blur transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-[1px] hover:border-border-default hover:shadow-[0_10px_24px_-16px_rgba(15,23,42,0.3)]"
                >
                  <Icon className={`h-[15px] w-[15px] ${item.accent ? 'text-brand' : 'text-text-faint'}`} strokeWidth={2} />
                  <span className={`${HEADING_FONT} text-[24px] font-medium leading-[28px] tabular-nums text-text-primary`}>{item.value}</span>
                  <span className="text-[12.5px] leading-[16px] text-text-secondary">{item.label}</span>
                </button>
              );
            })}
          </div>
        </Motion.section>
      )}

      <Motion.section {...enter(5)} className="mt-[22px]" aria-label="Start with">
        <p className="mb-[6px] text-[11.5px] font-semibold uppercase tracking-[0.07em] text-text-faint">Start with</p>
        <div className="flex flex-col">
          {STARTERS.map((starter) => {
            const Icon = starter.icon;
            return (
              <button
                key={starter.title}
                type="button"
                onClick={() => onPick(starter.prompt)}
                className="group -mx-[8px] flex cursor-pointer items-center gap-[10px] rounded-[10px] px-[8px] py-[8px] text-left transition-colors hover:bg-[color-mix(in_srgb,var(--color-surface)_70%,transparent)]"
              >
                <Icon className="h-[15px] w-[15px] shrink-0 text-text-faint transition-colors group-hover:text-brand" strokeWidth={2} />
                <span className="flex-1 text-[14px] text-text-primary">{starter.title}</span>
                <ArrowRight className="h-[14px] w-[14px] text-text-faint opacity-0 transition-[opacity,transform] group-hover:translate-x-[2px] group-hover:opacity-100" />
              </button>
            );
          })}
        </div>
      </Motion.section>
    </div>
  );
}
