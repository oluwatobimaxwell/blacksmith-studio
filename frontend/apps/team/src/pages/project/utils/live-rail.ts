import type { DeployTarget } from '@blacksmith/api'
import type { LiveDotIntent } from '@blacksmith/ui-kit'
import { describeActivityGroup, type ActivityGroup, type GroupableEvent } from '@blacksmith/common/sprint-activity'

/** One line of the live rail: who did what, or what an environment's deploy came to, and when. */
export interface LiveRailItem {
  key: string
  at: string
  /** Who, for a teammate's or person's move; none for a deploy. */
  actor: string
  text: string
  tone: LiveDotIntent
}

/** How many lines the rail shows. */
const SHOWN = 10

function deployItem(environment: DeployTarget): LiveRailItem | null {
  const { latest } = environment
  if (!latest) return null
  const at = latest.finished_at ?? latest.created_at
  if (latest.state === 'failed')
    return { key: `deploy-${latest.id}`, at, actor: '', text: `${environment.name} deploy failed`, tone: 'danger' }
  if (latest.state === 'running')
    return { key: `deploy-${latest.id}`, at, actor: '', text: `${environment.name} is deploying`, tone: 'working' }
  return { key: `deploy-${latest.id}`, at, actor: '', text: `${environment.name} deployed`, tone: 'success' }
}

/** The project as it moves, newest first: the sprint's latest activity, repeats folded, among each environment's
 *  newest deploy. */
export function liveRail(groups: ActivityGroup<GroupableEvent>[], environments: DeployTarget[]): LiveRailItem[] {
  const moves = groups.map((group): LiveRailItem => ({
    key: group.latest.id,
    at: group.latest.created_at,
    actor: group.latest.actor?.name ?? 'Someone',
    text: describeActivityGroup(group),
    tone: 'primary',
  }))
  const deploys = environments.map(deployItem).filter((item): item is LiveRailItem => item !== null)
  return [...moves, ...deploys].sort((a, b) => b.at.localeCompare(a.at)).slice(0, SHOWN)
}
