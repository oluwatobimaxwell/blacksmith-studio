import pluralize from 'pluralize'
import type { HeadlinePart } from '@/shared/components/headline-parts'
import type { StandingTone } from '@/shared/utils/health-glow'
import type { WorkTotals } from './work-totals'

export interface WorkHeadline {
  /** How the workspace stands, worst first. */
  tone: StandingTone
  chips: HeadlinePart[]
}

/** The workspace in one line of chips, worst first: what is down or off track, then what is running, else all
 *  clear. */
export function workHeadline({ environments, offTrack, atRisk, running }: WorkTotals): WorkHeadline {
  const trouble = [
    {
      key: 'down',
      count: environments.down,
      text: `${pluralize('environment', environments.down, true)} down`,
      tone: 'danger' as const,
    },
    { key: 'off', count: offTrack, text: `${pluralize('sprint', offTrack, true)} off track`, tone: 'danger' as const },
    { key: 'risk', count: atRisk, text: `${pluralize('sprint', atRisk, true)} at risk`, tone: 'warning' as const },
    {
      key: 'check',
      count: environments.attention,
      text: `${pluralize('environment', environments.attention, true)} to check`,
      tone: 'warning' as const,
    },
  ]
    .filter((part) => part.count > 0)
    .map(({ key, text, tone }) => ({ key, text, tone }))
  const tone: StandingTone = trouble.some((part) => part.tone === 'danger')
    ? 'danger'
    : trouble.length
      ? 'warning'
      : 'success'
  const calm: HeadlinePart = running
    ? {
        key: 'running',
        text: `${pluralize('sprint', running, true)} running`,
        tone: trouble.length ? undefined : 'success',
      }
    : { key: 'running', text: 'No sprint running' }

  return {
    tone,
    chips: trouble.length ? [...trouble, calm] : [{ key: 'clear', text: 'All clear', tone: 'success' }, calm],
  }
}
