import type { TaskStatusEnum } from '@blacksmith/api'
import { FLOW_STAGE_ORDER } from '@/shared/utils'

interface GridCell {
  col: number
  row: number
}

/** Where each stage sits: the path in one row, left to right, and Maintain under Test, between Done that raises it and
 *  Build that fixes it. */
export const STAGE_GRID: Partial<Record<TaskStatusEnum, GridCell>> = {
  ...Object.fromEntries(FLOW_STAGE_ORDER.map((stage, col) => [stage, { col, row: 0 }])),
  maintain: { col: FLOW_STAGE_ORDER.indexOf('test'), row: 1 },
}

const START: GridCell = { col: 0, row: 0 }

/** A stage's cell; a stage Flow does not draw sits at the start. */
export function stageCell(stage: TaskStatusEnum): GridCell {
  return STAGE_GRID[stage] ?? START
}
