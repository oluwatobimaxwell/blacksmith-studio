import { tasksRetrieveQueryKey } from '@blacksmith/api'
import { taskInvalidationKeys } from '@blacksmith/common/queries/tasks'

/** What a change to one Flow ticket makes stale: the ticket's lists, the boards and its own page. */
export const flowTicketKeys = (taskId: string) => [
  ...taskInvalidationKeys(),
  tasksRetrieveQueryKey({ path: { id: taskId } }),
]
