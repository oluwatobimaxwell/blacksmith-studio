import { authMeRetrieveOptions, useApiQuery } from '@blacksmith/api'
import { useLiveTasksList } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'

interface UseSprintBoardDataOptions {
  sprintId: string | undefined
  /** Only what a Flow board shows: every ticket on a stage, and Done only lately. */
  onFlowBoard?: boolean
}

/**
 * Data fetched by the sprint board itself: the task list scoped to
 * the sprint, plus the current Django user id so cells can highlight
 * rows assigned to "you". Kept out of `useSprintDetail` so the page
 * orchestrator doesn't carry board-internal concerns.
 *
 * `currentUserId` is the Django integer id (what `Task.assignee_user`
 * references) — distinct from the Firebase / auth-provider user id.
 */
export function useSprintBoardData({ sprintId, onFlowBoard }: UseSprintBoardDataOptions) {
  const { projectId } = useCurrentProject()
  const tasksQuery = useLiveTasksList({ projectId, sprintId, onFlowBoard })
  const meQuery = useApiQuery({ ...authMeRetrieveOptions() })

  return {
    tasks: tasksQuery.data?.results ?? [],
    currentUserId: meQuery.data?.id ?? null,
    isLoading: tasksQuery.isLoading,
    errorMessage: tasksQuery.errorMessage ?? null,
  }
}
