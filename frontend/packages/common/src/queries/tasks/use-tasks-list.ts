import { tasksList, tasksListOptions, tasksListQueryKey, type TaskStatusEnum, useApiQuery } from '@blacksmith/api'
import { everyPage } from '../every-page'

interface UseTasksListOptions {
  sprintId: string | undefined
  status?: TaskStatusEnum
  assigneeUserId?: string
  /** Only what a Flow board shows: every ticket on a stage, and Done only lately. */
  onFlowBoard?: boolean
  enabled?: boolean
}

/** Prefix key for every task list query — pass to `invalidateQueries`
 *  after any mutation that could shift task buckets. */
export function tasksListQueryKeyPrefix() {
  return tasksListQueryKey()
}

/**
 * Tasks scoped to a sprint, with optional server-side status /
 * assignee filters. Each filter pill on the sprint board mounts one
 * of these; the WS broadcast invalidates the prefix on any change.
 */
export function useTasksList({ sprintId, status, assigneeUserId, onFlowBoard, enabled = true }: UseTasksListOptions) {
  const options = tasksListOptions({
    query: {
      sprint_id: sprintId ?? '',
      ...(status ? { status } : {}),
      ...(assigneeUserId ? { assignee_user_id: assigneeUserId } : {}),
      ...(onFlowBoard ? { on_flow_board: true } : {}),
    },
  })
  // Every caller reads the whole sprint as one set (the board, task navigation, "my open work"), and a Flow board
  // never ends, so every page is read, not the first.
  return useApiQuery({
    ...options,
    queryFn: ({ queryKey, signal }) =>
      everyPage((page, pageSize) =>
        tasksList({
          ...queryKey[0],
          query: { ...queryKey[0].query, page, page_size: pageSize },
          signal,
          throwOnError: true,
        }).then(({ data }) => data),
      ),
    enabled: enabled && !!sprintId,
  })
}
