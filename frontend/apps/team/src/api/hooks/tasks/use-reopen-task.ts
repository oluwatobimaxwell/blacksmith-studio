import { tasksReopenCreateMutation, tasksRetrieveQueryKey, useApiMutation } from '@blacksmith/api'
import { taskInvalidationKeys } from '@blacksmith/common/queries/tasks'

/** Take back closing a ticket: it goes back to where it was before it closed, its checks kept. */
export function useReopenTask(taskId: string) {
  return useApiMutation({
    ...tasksReopenCreateMutation(),
    invalidateKeys: [...taskInvalidationKeys(), tasksRetrieveQueryKey({ path: { id: taskId } })],
  })
}
