import { newTaskKey } from './new-task-key'
import type { SprintTaskValues } from './sprint-form-values'

/** A task just added to the list, not saved yet. */
export function emptyTask(): SprintTaskValues {
  return {
    key: newTaskKey(),
    title: '',
    description: '',
    priority: 'medium',
    domain: 'generic',
    assigneeUserId: null,
    dependsOn: [],
  }
}
