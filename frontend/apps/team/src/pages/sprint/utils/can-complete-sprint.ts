import type { Sprint } from '@blacksmith/api'
import { sprintProgress } from '@/shared/utils'

/**
 * Whether the sprint will accept the `complete-when-ready`
 * transition: running, with nothing left open.
 *
 * One predicate because two surfaces ask the same question — the
 * completion banner above the board, and the header kebab's
 * "Complete sprint" item — and a banner offering a transition the
 * kebab thinks is unavailable is worse than either answer alone.
 *
 * Mirrors the server gate, which counts cancelled work as closed.
 * A sprint with no tasks at all is not "done", it is empty:
 * `sprintProgress` reports `isAllDone` false for an empty scope, so
 * neither surface offers to wrap up a sprint nobody has worked.
 */
export function canCompleteSprint(sprint: Sprint | undefined): boolean {
  if (!sprint || sprint.status !== 'active' || !sprint.task_counts) return false
  return sprintProgress(sprint.task_counts).isAllDone
}
