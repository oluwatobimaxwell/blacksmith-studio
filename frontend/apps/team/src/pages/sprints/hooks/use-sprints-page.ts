import { useLiveSprintCounts } from '@blacksmith/common/live'
import { useSprintDrafts } from '@/api/hooks/sprint-studio'
import { useCurrentProject } from '@/shared/hooks'

/** The Sprints page: the project, its sprints still being planned in the sprint plan, and whether it has had none at
 *  all yet. */
export function useSprintsPage() {
  const { projectId = '' } = useCurrentProject()
  const drafts = useSprintDrafts(projectId)
  const counts = useLiveSprintCounts(projectId)
  const draftList = drafts.data?.results ?? []
  return {
    projectId,
    drafts: draftList,
    isEmpty: !counts.isLoading && !Object.values(counts.data ?? {}).some(Boolean) && draftList.length === 0,
  }
}
