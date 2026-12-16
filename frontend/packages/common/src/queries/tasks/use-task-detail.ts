import { tasksRetrieveOptions, useApiQuery } from '@blacksmith/api'

interface UseTaskDetailOptions {
  taskId: string | undefined
  enabled?: boolean
}

export function useTaskDetail({ taskId, enabled = true }: UseTaskDetailOptions) {
  return useApiQuery({
    ...tasksRetrieveOptions({ path: { id: taskId ?? '' } }),
    enabled: enabled && !!taskId,
  })
}
