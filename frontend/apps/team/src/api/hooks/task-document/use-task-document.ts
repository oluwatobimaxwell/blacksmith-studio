import { taskDocumentRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** A task as its document reads it, with the other tasks on its sprint. */
export function useTaskDocument(taskId: string) {
  return useApiQuery({
    ...taskDocumentRetrieveOptions({ path: { task_id: taskId } }),
    enabled: Boolean(taskId),
  })
}
