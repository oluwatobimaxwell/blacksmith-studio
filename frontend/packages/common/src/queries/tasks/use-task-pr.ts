import { tasksPrRetrieveOptions, useApiQuery } from '@blacksmith/api'

interface UseTaskPrOptions {
  taskId: string | undefined
  enabled?: boolean
}

export function useTaskPr({ taskId, enabled = true }: UseTaskPrOptions) {
  return useApiQuery({
    ...tasksPrRetrieveOptions({ path: { id: taskId ?? '' } }),
    enabled: enabled && !!taskId,
    retry: false,
  })
}
