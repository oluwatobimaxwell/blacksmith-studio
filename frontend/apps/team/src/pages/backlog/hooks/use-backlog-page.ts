import type { Task } from '@blacksmith/api'
import { useStableCallback } from '@blacksmith/common/hooks'
import { usePlace } from '@blacksmith/common/place'
import { useProjectBacklog } from '@/api/hooks/sprints'
import { BOARD_LAYOUTS, useBoardLayout, useSprintBoard } from '@/pages/sprint'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { useTicketDrawer } from '@/shared/ticket-link'

/** The backlog's tasks, on the board or as a list and narrowed by its filters, opening each, and adding one for someone
 *  who plans the project's sprints. */
export function useBacklogPage() {
  const { projectId, project } = useCurrentProject()
  const { go } = usePlace()
  const p = useBuildPath()
  const backlog = useProjectBacklog(projectId)
  const backlogId = backlog.data?.id
  const board = useSprintBoard({ sprintId: backlogId })
  const drawer = useTicketDrawer()

  const openTask = useStableCallback((task: Task) => drawer.open(task.id))

  return {
    ...useBoardLayout({ layouts: BOARD_LAYOUTS }),
    projectId,
    backlogId,
    board,
    isLoading: backlog.isLoading,
    errorMessage: backlog.errorMessage,
    openTask,
    /** Undefined for someone who cannot add one. */
    addTask:
      project?.can_manage_sprints && backlogId ? () => go(p.build(Path.TaskNew, { sprintId: backlogId })) : undefined,
  }
}

export type BacklogPageModel = ReturnType<typeof useBacklogPage>
