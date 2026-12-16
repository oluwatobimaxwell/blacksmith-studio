import { SprintStatusEnum, type Sprint } from '@blacksmith/api'

/** How soon a sprint of each status is offered: the running one first, then those coming, then those done. */
const RANK: Partial<Record<Sprint['status'], number>> = {
  [SprintStatusEnum.ACTIVE]: 0,
  [SprintStatusEnum.PLANNED]: 1,
  [SprintStatusEnum.DRAFT]: 2,
  [SprintStatusEnum.COMPLETED]: 3,
}

/** The `most` sprints worth going back to: none archived nor the backlog, the running one first, then those coming,
 *  then those done, the latest changed first within each. */
export function recentSprints(sprints: readonly Sprint[], most: number): Sprint[] {
  return sprints
    .filter((sprint) => !sprint.is_backlog && RANK[sprint.status] !== undefined)
    .sort((a, b) => RANK[a.status]! - RANK[b.status]! || b.updated_at.localeCompare(a.updated_at))
    .slice(0, most)
}
