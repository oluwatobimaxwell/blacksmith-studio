import { taskDocumentSprintsRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** A new task's document on a sprint: the sprint and the tasks already on it. Fresh each time it opens, so its
 *  `saved_at` is when the page opened. */
export function useNewTaskDocument(sprintId: string) {
  return useApiQuery({
    ...taskDocumentSprintsRetrieveOptions({ path: { sprint_id: sprintId } }),
    enabled: Boolean(sprintId),
    staleTime: 0,
    gcTime: 0,
  })
}
