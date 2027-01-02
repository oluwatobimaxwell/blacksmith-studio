import type { FlowBoard, FlowStageCount, Task } from '@blacksmith/api'

import { boardQueued } from '@/features/flow'

export interface FlowColumn {
  stage: FlowStageCount
  tasks: Task[]
  itemIds: string[]
  /** Code is being written in it now: Build, with a ticket. */
  isLive: boolean
  /** Tickets waiting in its queue to come in. */
  waiting: number
}

/** The board's tickets under its columns, in the server's order: urgent first, then as the list gives them. Done holds
 *  only what closed since the board's `done_since`. */
export function flowColumns(board: FlowBoard, tasks: readonly Task[]): FlowColumn[] {
  const shownSince = Date.parse(board.done_since)
  return board.stages.map((stage) => {
    const shown = tasks
      .filter((task) => task.status === stage.stage)
      .filter(
        (task) => stage.stage !== 'done' || (task.completed_at !== null && Date.parse(task.completed_at) >= shownSince),
      )
      .sort((a, b) => Number(b.expedite) - Number(a.expedite))
    return {
      stage,
      tasks: shown,
      itemIds: shown.map((task) => task.id),
      isLive: stage.stage === 'build' && stage.count > 0,
      waiting: boardQueued(board).filter((entry) => entry.stage === stage.stage).length,
    }
  })
}
