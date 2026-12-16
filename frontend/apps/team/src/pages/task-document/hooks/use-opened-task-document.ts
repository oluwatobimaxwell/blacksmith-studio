import { useNewTaskDocument, useTaskDocument } from '@/api/hooks/task-document'

/** The task in the URL as its document, or a new task's on its sprint when there is no task yet. */
export function useOpenedTaskDocument(sprintId: string, taskId: string | undefined) {
  const existing = useTaskDocument(taskId ?? '')
  const fresh = useNewTaskDocument(taskId ? '' : sprintId)
  return taskId ? existing : fresh
}
