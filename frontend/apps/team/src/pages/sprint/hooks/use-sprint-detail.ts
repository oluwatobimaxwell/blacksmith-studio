import { useLiveSprint } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'

interface UseSprintDetailOptions {
  sprintId: string | undefined
}

/**
 * Page-level read for the sprint header — sprint metadata + loading
 * and error state. Tasks are NOT fetched here; the `SprintBoard`
 * owns its own task query so the page orchestrator stays focused on
 * the hero / pulse / panel layout.
 */
export function useSprintDetail({ sprintId }: UseSprintDetailOptions) {
  const { projectId } = useCurrentProject()
  const sprintQuery = useLiveSprint(projectId, sprintId)
  return {
    sprint: sprintQuery.data,
    isLoading: sprintQuery.isLoading,
    errorMessage: sprintQuery.errorMessage ?? null,
  }
}
