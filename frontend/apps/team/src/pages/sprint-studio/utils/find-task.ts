import type { SprintTaskValues } from './sprint-form-values'

/** Where a task the agent names sits in the list: by the key it gave it, or by its id. -1 when it is not there. */
export function findTask(tasks: SprintTaskValues[], key: string): number {
  return tasks.findIndex((task) => task.key === key || task.id === key)
}
