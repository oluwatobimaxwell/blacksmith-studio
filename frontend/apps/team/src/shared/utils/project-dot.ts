import type { WorkProject } from '@blacksmith/api'
import type { LiveDotIntent } from '@blacksmith/ui-kit'
import { environmentStanding } from '@/shared/utils/environment-standing'

/** How a project stands, as a dot: red for an environment down or a sprint off track, amber for one at risk, green
 *  with a sprint running, none otherwise. */
export function projectDot(work: WorkProject | undefined): LiveDotIntent | null {
  if (!work) return null
  const isDown = work.environments.some((environment) => environmentStanding(environment).standing === 'down')
  if (isDown || work.sprint?.health === 'off_track') return 'danger'
  if (work.sprint?.health === 'at_risk') return 'warning'
  return work.sprint ? 'success' : null
}

/** Each project's dot, by its id, from the work overview's rows: a project it does not list has none. */
export function projectDots(rows: WorkProject[]): (projectId: string) => LiveDotIntent | null {
  const byId = new Map(rows.map((row) => [row.id, row]))
  return (projectId) => projectDot(byId.get(projectId))
}
