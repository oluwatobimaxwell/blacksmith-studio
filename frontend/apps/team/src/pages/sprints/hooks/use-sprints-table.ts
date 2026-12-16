import type { Sprint } from '@blacksmith/api'
import { useLiveSprintCounts, useLiveSprintsList } from '@blacksmith/common/live'
import { usePlace } from '@blacksmith/common/place'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useStateParam } from '@/shared/hooks'
import type { SprintTab } from '../utils'

/** The project's sprints of the tab picked, kept in the URL, with how many each tab holds; a row opens its
 *  sprint. */
export function useSprintsTable(projectId: string) {
  const { go } = usePlace()
  const p = useBuildPath()
  const [tab, setTab] = useStateParam<SprintTab>('status', 'active')
  const counts = useLiveSprintCounts(projectId)
  const list = useLiveSprintsList({ projectId, status: tab })
  return {
    tab,
    setTab,
    counts: counts.data,
    sprints: list.data?.results ?? [],
    isLoading: list.isLoading,
    open: (sprint: Sprint) => go(p.build(Path.SprintDetail, { sprintId: sprint.id })),
  }
}
