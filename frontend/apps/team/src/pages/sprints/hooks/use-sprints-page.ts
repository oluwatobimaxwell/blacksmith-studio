import { useCurrentProject } from '@/shared/hooks'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { sprintGroups } from '../utils'
import { useSprintsByStage } from './use-sprints-by-stage'

/** The Sprints page: every sprint in groups by where it stands, each row's address, and whether the project has had
 *  none at all yet. */
export function useSprintsPage() {
  const { projectId = '' } = useCurrentProject()
  const p = useBuildPath()
  const { isLoading, ...sprints } = useSprintsByStage(projectId)
  const groups = sprintGroups(sprints, {
    sprint: (sprintId) => p.build(Path.SprintDetail, { sprintId }),
    draft: (sprintId) => p.build(Path.SprintStudio, { sprintId }),
  })
  return { groups, isLoading, isEmpty: !isLoading && groups.length === 0 }
}
