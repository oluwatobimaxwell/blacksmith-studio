import type { SprintTaskValues } from './sprint-form-values'
import { taskLabel } from './task-label'

/** The tasks in the list that wait on the one named `key`, as the list labels them. */
export function neededBy(tasks: SprintTaskValues[], key: string): string[] {
  return tasks.flatMap((task, index) => (task.dependsOn.includes(key) ? [taskLabel(index, task.title)] : []))
}
