import { useMemo } from 'react'
import { useCurrentProject } from '@blacksmith/common/hooks'
import { useFlowBoard } from '@/api/hooks/flow'
import { flowRoom, type FlowRoom } from '../utils/flow-room'

/** Where the project's tickets wait for room, read once from its Flow board, live: for the board and for a ticket's
 *  drawer alike, wherever in the project it opens. Nothing off Flow. */
export function useProjectFlowRoom(projectId: string): FlowRoom {
  const { project } = useCurrentProject()
  const board = useFlowBoard(project?.is_flow ? projectId : undefined)
  return useMemo(() => flowRoom(board.data), [board.data])
}
