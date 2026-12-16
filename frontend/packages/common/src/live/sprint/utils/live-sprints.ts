import type { PaginatedSprintList, Sprint, SprintCounts } from '@blacksmith/api'

/** Planned sprints read forwards, soonest first; every other list newest first. As the list endpoint orders them. */
function ordered(sprints: Sprint[], status: string | undefined): Sprint[] {
  const forwards = status === 'planned'
  return [...sprints].sort((a, b) => {
    const byDate = a.start_date.localeCompare(b.start_date) || a.number - b.number
    return forwards ? byDate : -byDate
  })
}

/** One status's sprints, from the project's latest set, in the list endpoint's shape. */
export function liveSprintsPage(
  sprints: Sprint[] | undefined,
  status: string | undefined,
  db: PaginatedSprintList | undefined,
): PaginatedSprintList | undefined {
  if (!sprints || !db) return db
  const results = ordered(status ? sprints.filter((sprint) => sprint.status === status) : sprints, status)
  return { ...db, count: results.length, results }
}

/** The sprints menu's badges, tallied from the project's latest set. */
export function liveSprintCounts(
  sprints: Sprint[] | undefined,
  db: SprintCounts | undefined,
): SprintCounts | undefined {
  if (!sprints || !db) return db
  const count = (status: Sprint['status']) => sprints.filter((sprint) => sprint.status === status).length
  return {
    planned: count('planned'),
    active: count('active'),
    completed: count('completed'),
    archived: count('archived'),
  }
}
