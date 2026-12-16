import type { WorkProject } from '@blacksmith/api'
import {
  PULL_REQUEST_STATES,
  pullRequestCountList,
  pullRequestTotal,
  type PullRequestCount,
  type PullRequestState,
} from '@/shared/utils/pull-request-look'
import { environmentStanding, type EnvironmentStanding } from '@/shared/utils/environment-standing'

/** The workspace's work and infrastructure, added up across the projects shown. */
export interface WorkTotals {
  projects: number
  /** Projects with a sprint running, and without one. */
  running: number
  idle: number
  offTrack: number
  atRisk: number
  tasksDone: number
  tasksTotal: number
  /** Tasks done of those in the running sprints, 0 to 100. */
  pct: number
  environments: Record<EnvironmentStanding, number>
  /** Open pull requests by review state, ready to merge first, the empty ones left out. */
  pullRequests: PullRequestCount[]
  openPullRequests: number
}

export function workTotals(projects: WorkProject[]): WorkTotals {
  const sprints = projects.flatMap((project) => (project.sprint ? [project.sprint] : []))
  const tasksDone = sprints.reduce((sum, sprint) => sum + sprint.tasks_done, 0)
  const tasksTotal = sprints.reduce((sum, sprint) => sum + sprint.tasks_total, 0)
  const environments: Record<EnvironmentStanding, number> = { down: 0, attention: 0, up: 0, idle: 0 }
  for (const environment of projects.flatMap((project) => project.environments)) {
    environments[environmentStanding(environment).standing] += 1
  }
  const pullRequests = Object.fromEntries(
    PULL_REQUEST_STATES.map((state) => [
      state,
      projects.reduce((sum, project) => sum + project.pull_requests[state], 0),
    ]),
  ) as Record<PullRequestState, number>

  return {
    projects: projects.length,
    running: sprints.length,
    idle: projects.length - sprints.length,
    offTrack: sprints.filter((sprint) => sprint.health === 'off_track').length,
    atRisk: sprints.filter((sprint) => sprint.health === 'at_risk').length,
    tasksDone,
    tasksTotal,
    pct: tasksTotal ? Math.round((tasksDone / tasksTotal) * 100) : 0,
    environments,
    pullRequests: pullRequestCountList(pullRequests),
    openPullRequests: pullRequestTotal(pullRequests),
  }
}
