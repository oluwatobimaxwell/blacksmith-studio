import { useQueryClient } from '@tanstack/react-query'
import {
  taskDocumentRetrieveQueryKey,
  taskDocumentUpdateMutation,
  tasksRetrieveQueryKey,
  useApiMutation,
  type TaskDocument,
  type TaskDocumentInputRequest,
} from '@blacksmith/api'
import { withVariables } from '../utils'
import { invalidateTaskLists } from './invalidate-task-lists'

/** Save the task whole, as its document reads. The saved document replaces the cached one. */
export function useSaveTaskDocument(taskId: string) {
  const queryClient = useQueryClient()
  return useApiMutation<TaskDocument, TaskDocumentInputRequest>({
    mutationFn: withVariables(taskDocumentUpdateMutation(), (body: TaskDocumentInputRequest) => ({
      path: { task_id: taskId },
      body,
    })),
    onSuccess: (saved) => {
      queryClient.setQueryData(taskDocumentRetrieveQueryKey({ path: { task_id: taskId } }), saved)
      void queryClient.invalidateQueries({ queryKey: tasksRetrieveQueryKey({ path: { id: taskId } }) })
      invalidateTaskLists(queryClient)
    },
  })
}
