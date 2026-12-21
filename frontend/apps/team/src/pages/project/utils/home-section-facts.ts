import type { DeployTarget, Sprint } from '@blacksmith/api'
import { runningSprintRow } from '@/shared/utils'
import { environmentsAtAGlance } from './environments-at-a-glance'
import type { HomeSectionFacts } from './home-section-groups'
import type { NeedItem } from './need-item'
import type { OpenPullRequest } from './open-pull-requests'
import type { ProjectHealth } from './project-health'

interface Input {
  health: ProjectHealth
  needs: NeedItem[]
  sprint: Sprint | null
  pullRequests: OpenPullRequest[]
  environments: DeployTarget[]
}

/** What each of the home's sections says on its tab: the project's health on Overview with how much waits on
 *  the reader; the running sprint by name; how many pull requests are open, and how
 *  many are ready to merge; and the worst environment by name. */
export function homeSectionFacts({ health, needs, sprint, pullRequests, environments }: Input): HomeSectionFacts {
  const ready = pullRequests.filter((pr) => pr.state === 'approved').length
  const glance = environmentsAtAGlance(environments)
  const running = sprint ? runningSprintRow(sprint) : null
  return {
    overview: {
      meta: needs.length ? `${needs.length} wait on you` : undefined,
      hint: { dot: health.tone, label: String(health.score) },
    },
    sprint:
      sprint && running ? { meta: `${sprint.name} · ${running.line}`, hint: running.hint } : { meta: 'None running' },
    'pull-requests': ready
      ? { count: pullRequests.length, hint: { dot: 'success', label: `${ready} ready` } }
      : { count: pullRequests.length },
    environments: glance ? { meta: glance.line, hint: { dot: glance.dot } } : {},
  }
}
