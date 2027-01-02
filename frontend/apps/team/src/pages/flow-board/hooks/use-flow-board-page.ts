import { useMemo } from 'react'
import type { Task } from '@blacksmith/api'
import { useStableCallback } from '@blacksmith/common/hooks'
import { usePlace } from '@blacksmith/common/place'
import { useFlowBoard } from '@/api/hooks/flow'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { useBoardLayout, useSprintBoardData } from '@/pages/sprint'
import { useTicketDrawer } from '@/shared/ticket-link'
import { flowRoom } from '@/features/flow'
import { FLOW_LAYOUT_PAGE, FLOW_LAYOUTS, flowColumns, waitsOn } from '../utils'

/** A Flow board: its columns with their tickets and limits, drawn as the board, a list or the flow, what waits for room, what
 *  waits on the person, opening a ticket and adding one. */
export function useFlowBoardPage() {
  const { projectId, project } = useCurrentProject()
  const { go } = usePlace()
  const p = useBuildPath()
  const board = useFlowBoard(projectId)
  const { layout, setLayout } = useBoardLayout({ layouts: FLOW_LAYOUTS, keepAs: `work:${projectId}` })
  const drawer = useTicketDrawer()
  const boardId = board.data?.board_id
  const { tasks, currentUserId, isLoading, errorMessage } = useSprintBoardData({ sprintId: boardId, onFlowBoard: true })

  const columns = useMemo(() => (board.data ? flowColumns(board.data, tasks) : []), [board.data, tasks])
  const waitingOnYou = useMemo(
    () => (board.data ? waitsOn(board.data, tasks, currentUserId) : []),
    [board.data, tasks, currentUserId],
  )
  const room = useMemo(() => flowRoom(board.data), [board.data])

  const openTask = useStableCallback((task: Task) => drawer.open(task.id))
  // A new ticket starts in Backlog. Only for somebody who plans the project's work.
  const addTask =
    project?.can_manage_sprints && boardId ? () => go(p.build(Path.TaskNew, { sprintId: boardId })) : undefined

  return {
    projectId,
    isProjectKnown: project !== undefined,
    isFlow: project?.is_flow === true,
    columns,
    layout,
    setLayout,
    layoutPage: FLOW_LAYOUT_PAGE[layout],
    tasks,
    currentUserId,
    waitingOnYou,
    room,
    openTask,
    /** Undefined for someone who cannot add one. */
    addTask,
    isLoading: board.isLoading || isLoading,
    errorMessage: board.errorMessage ?? errorMessage,
  }
}

export type FlowBoardPageModel = ReturnType<typeof useFlowBoardPage>
