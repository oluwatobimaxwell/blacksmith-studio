import type { Task, TaskStatusEnum } from '@blacksmith/api'
import type { FlowColumn } from '../../utils'
import type { StageMapNode } from './flow-map-types'
import { stagePosition } from './stage-position'

/** A node per stage on the board, where it sits, with its tickets and whether it is the one opened beside the flow.
 *  What runs in it, it reads from the flow's store itself. */
export function stageNodes(
  columns: readonly FlowColumn[],
  focused: TaskStatusEnum | null,
  onOpen: (task: Task) => void,
): StageMapNode[] {
  return columns.map(({ stage, tasks }) => ({
    id: stage.stage,
    type: 'stage',
    position: stagePosition(stage.stage),
    draggable: false,
    selectable: false,
    data: { stage, tasks, isFocused: focused === stage.stage, onOpen },
  }))
}
