import { findTask } from './find-task'
import type { SprintTaskValues } from './sprint-form-values'

/** The list without the task named `key`, and with nothing left waiting on it. */
export function removeTask(tasks: SprintTaskValues[], key: string): SprintTaskValues[] {
  const gone = tasks[findTask(tasks, key)]
  if (!gone) return tasks
  return tasks
    .filter((task) => task !== gone)
    .map((task) => ({ ...task, dependsOn: task.dependsOn.filter((each) => each !== gone.key) }))
}
