import { tasksListOptions, tasksListQueryKey, type TaskStatusEnum, useApiQuery } from '@blacksmith/api'
import { MAX_PAGE_SIZE } from '../pagination'

// Every caller of this hook wants the whole sprint, not a page of it —
// the board, task navigation, and "my open work" all read the result
// as a complete set and either render it whole or filter/cap it
// client-side. The server's own default page size is 20, which every
// one of them was silently truncating against; the ceiling is
// comfortably above any real sprint's task count.
const SPRINT_TASKS_PAGE_SIZE = MAX_PAGE_SIZE

interface UseTasksListOptions {
  sprintId: string | undefined
  status?: TaskStatusEnum
  assigneeUserId?: string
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
export function useTasksList({ sprintId, status, assigneeUserId, enabled = true }: UseTasksListOptions) {
  return useApiQuery({
    ...tasksListOptions({
      query: {
        sprint_id: sprintId ?? '',
        page_size: SPRINT_TASKS_PAGE_SIZE,
        ...(status ? { status } : {}),
        ...(assigneeUserId ? { assignee_user_id: assigneeUserId } : {}),
      },
    }),
    enabled: enabled && !!sprintId,
  })
}
