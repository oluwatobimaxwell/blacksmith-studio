import type { WorkSprint } from '@blacksmith/api'
import { sprintEnds } from '@blacksmith/common/org/overview'

/** Under a project's name: its running sprint and when it ends, or that none is running. */
export function projectWorkLine(sprint: WorkSprint | null, now = new Date()): string {
  if (!sprint) return 'No sprint running'
  return sprint.end_date ? `Sprint ${sprint.number} · ${sprintEnds(sprint.end_date, now)}` : `Sprint ${sprint.number}`
}
