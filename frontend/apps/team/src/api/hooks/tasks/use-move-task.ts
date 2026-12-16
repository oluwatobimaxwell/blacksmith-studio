import { tasksMoveCreateMutation, tasksRetrieveQueryKey, useApiMutation } from '@blacksmith/api'
import { taskInvalidationKeys } from '@blacksmith/common/queries/tasks'

/** A ticket onto another sprint of its project, running or still to come. */
export function useMoveTask(taskId: string) {
  return useApiMutation({
    ...tasksMoveCreateMutation(),
    invalidateKeys: [...taskInvalidationKeys(), tasksRetrieveQueryKey({ path: { id: taskId } })],
  })
}
