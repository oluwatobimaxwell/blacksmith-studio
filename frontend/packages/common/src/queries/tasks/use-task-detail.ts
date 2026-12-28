import { useQueryClient } from '@tanstack/react-query'
import { tasksRetrieveOptions, useApiQuery } from '@blacksmith/api'
import { listedTask } from './utils/listed-task'

interface UseTaskDetailOptions {
  taskId: string | undefined
  enabled?: boolean
}

/** One ticket, shown at once from a list that holds it while its own read comes. */
export function useTaskDetail({ taskId, enabled = true }: UseTaskDetailOptions) {
  const client = useQueryClient()
  return useApiQuery({
    ...tasksRetrieveOptions({ path: { id: taskId ?? '' } }),
    enabled: enabled && !!taskId,
    placeholderData: () => (taskId ? listedTask(client, taskId) : undefined),
  })
}
