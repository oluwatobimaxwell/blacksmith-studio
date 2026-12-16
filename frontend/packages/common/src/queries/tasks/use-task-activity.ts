import { tasksActivityListOptions, tasksActivityListQueryKey, useApiQuery } from '@blacksmith/api'

interface UseTaskActivityArgs {
  taskId: string | undefined
  enabled?: boolean
  /** 1-based. Omit for the first page. */
  page?: number
  pageSize?: number
}

export function taskActivityQueryKey(taskId: string) {
  return tasksActivityListQueryKey({ path: { id: taskId } })
}

/**
 * One page of activity.
 *
 * The tabs badge asks for the first page and reads `count` off the
 * envelope, which is the whole total — so the badge is right without
 * paying for the feed. The feed asks for the page the reader is on.
 */
export function useTaskActivity({ taskId, enabled = true, page, pageSize }: UseTaskActivityArgs) {
  return useApiQuery({
    ...tasksActivityListOptions({
      path: { id: taskId ?? '' },
      query: {
        ...(page ? { page } : {}),
        ...(pageSize ? { page_size: pageSize } : {}),
      },
    }),
    enabled: enabled && !!taskId,
  })
}
