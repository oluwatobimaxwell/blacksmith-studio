import type { XYPosition } from '@xyflow/react'
import type { TaskStatusEnum } from '@blacksmith/api'
import { ROW_STEP, STAGE_GAP, STAGE_WIDTH } from './flow-map-constants'
import { stageCell } from './stage-grid'

/** Where a stage sits on the page, from its cell in the grid. */
export function stagePosition(stage: TaskStatusEnum): XYPosition {
  const { col, row } = stageCell(stage)
  return { x: col * (STAGE_WIDTH + STAGE_GAP), y: row * ROW_STEP }
}
