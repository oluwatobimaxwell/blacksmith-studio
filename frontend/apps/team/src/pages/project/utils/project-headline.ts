import type { HeadlinePart } from '@/shared/components/headline-parts'
import pluralize from 'pluralize'
import { formatList } from '@blacksmith/common'
import type { DeployTarget, OpenBySeverity, Sprint } from '@blacksmith/api'
import { environmentHealth } from '@blacksmith/common/environments'
import type { NeedItem } from './need-item'
import type { OpenPullRequest } from './open-pull-requests'
import { securityHeadline } from './security-headline'
import type { SprintVerdict } from './sprint-verdict'

interface Input {
  environments: DeployTarget[]
  sprint: Sprint | null | undefined
  verdict: SprintVerdict | null
  /** Its day and length: "day 1 of 15". */
  sprintDay: string
  pullRequests: OpenPullRequest[]
  needs: NeedItem[]
  /** The project's open security threats by severity, from the last scan. */
  threats?: OpenBySeverity
}

/**
 * The project in one line, worst first: what is down, the security threats open, then how the sprint stands and where it is in its days, what
 * waits to be merged or reviewed, and the tickets that are the reader's.
 */
export function projectHeadline({
  environments,
  sprint,
  verdict,
  sprintDay,
  pullRequests,
  needs,
  threats,
}: Input): HeadlinePart[] {
  const down = environments
    .filter((environment) => environmentHealth(environment).status.dot === 'danger')
    .map((environment) => environment.name)
  const ready = pullRequests.filter((pr) => pr.state === 'approved').length
  const mine = needs.filter((need) => need.kind === 'task').length
  const parts: (HeadlinePart | null)[] = [
    down.length
      ? { key: 'down', text: `${formatList(down)} ${down.length === 1 ? 'is' : 'are'} down`, tone: 'danger' }
      : null,
    securityHeadline(threats),
    sprint && verdict
      ? {
          key: 'sprint',
          text: `Sprint ${sprint.number} ${verdict.label.toLowerCase()}${sprintDay ? `, ${sprintDay}` : ''}`,
          tone: verdict.tone,
        }
      : { key: 'sprint', text: 'No sprint running' },
    ready
      ? { key: 'merge', text: `${pluralize('pull request', ready, true)} ready to merge`, tone: 'success' }
      : pullRequests.length
        ? { key: 'review', text: `${pluralize('pull request', pullRequests.length, true)} in review` }
        : null,
    mine ? { key: 'mine', text: `${pluralize('ticket', mine, true)} yours` } : null,
  ]
  return parts.filter((part): part is HeadlinePart => part !== null)
}
