import { findTask } from './find-task'
import type { SprintTaskValues } from './sprint-form-values'

/** The list with `task` put after the task named `after`, first for `start`, or last when that task is not there. */
export function placeTask(tasks: SprintTaskValues[], task: SprintTaskValues, after: string): SprintTaskValues[] {
  if (after === 'start') return [task, ...tasks]
  const at = findTask(tasks, after)
  if (at === -1) return [...tasks, task]
  return [...tasks.slice(0, at + 1), task, ...tasks.slice(at + 1)]
}
