import pluralize from 'pluralize'
import type { Deployment } from '@blacksmith/api'
import { groupByDay } from '../../../../utils/group-by-day'

export type DeploymentFilter = 'all' | 'succeeded' | 'failed'

/** The history's filters, each with how many deploys it keeps. */
export function deploymentFilters(deployments: Deployment[]): { value: DeploymentFilter; label: string }[] {
  const count = (state: string) => deployments.filter((each) => each.state === state).length
  return [
    { value: 'all', label: `All ${deployments.length}` },
    { value: 'succeeded', label: `Went live ${count('succeeded')}` },
    { value: 'failed', label: `Failed ${count('failed')}` },
  ]
}

export interface DeploymentDay {
  label: string
  /** "3 deploys · 1 failed". */
  summary: string
  deployments: Deployment[]
}

/** Whether a deploy matches what was typed: its commit's words, its commit, its branch, or who started it. */
function matches(deployment: Deployment, query: string): boolean {
  if (!query) return true
  const needle = query.toLowerCase()
  return [deployment.commit_message, deployment.commit_sha, deployment.branch, deployment.started_by].some((field) =>
    (field ?? '').toLowerCase().includes(needle),
  )
}

function daySummary(deployments: Deployment[]): string {
  const failed = deployments.filter((each) => each.state === 'failed').length
  return [pluralize('deploy', deployments.length, true), failed > 0 && `${failed} failed`].filter(Boolean).join(' · ')
}

/** The deploys the filter and the search keep, a group a day, newest first: "Today", "Yesterday", then "Mon 16 Nov",
 *  each with a line on how its day went. */
export function deploymentDays(deployments: Deployment[], filter: DeploymentFilter, query = ''): DeploymentDay[] {
  const kept = deployments.filter((each) => (filter === 'all' || each.state === filter) && matches(each, query.trim()))
  return groupByDay(kept, (each) => each.created_at).map((day) => ({
    label: day.label,
    summary: daySummary(day.items),
    deployments: day.items,
  }))
}
