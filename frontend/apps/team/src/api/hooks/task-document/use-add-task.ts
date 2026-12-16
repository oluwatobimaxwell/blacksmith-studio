import { useQueryClient } from '@tanstack/react-query'
import {
  taskDocumentSprintsCreateMutation,
  useApiMutation,
  type TaskDocument,
  type TaskDocumentInputRequest,
} from '@blacksmith/api'
import { withVariables } from '../utils'
import { invalidateTaskLists } from './invalidate-task-lists'

/** Add the task written in the document to its sprint. */
export function useAddTask(sprintId: string) {
  const queryClient = useQueryClient()
  return useApiMutation<TaskDocument, TaskDocumentInputRequest>({
    mutationFn: withVariables(taskDocumentSprintsCreateMutation(), (body: TaskDocumentInputRequest) => ({
      path: { sprint_id: sprintId },
      body,
    })),
    onSuccess: () => invalidateTaskLists(queryClient),
  })
}
