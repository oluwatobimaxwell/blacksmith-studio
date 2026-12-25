import type { TaskStatusEnum } from '@blacksmith/api'

interface GridCell {
  col: number
  row: number
}

/** Where each stage sits: the path in one row, left to right, and Maintain under Test, between Done that raises it and
 *  Build that fixes it. */
export const STAGE_GRID: Partial<Record<TaskStatusEnum, GridCell>> = {
  backlog: { col: 0, row: 0 },
  plan: { col: 1, row: 0 },
  specs: { col: 2, row: 0 },
  build: { col: 3, row: 0 },
  test: { col: 4, row: 0 },
  deploy: { col: 5, row: 0 },
  done: { col: 6, row: 0 },
  maintain: { col: 4, row: 1 },
}

const START: GridCell = { col: 0, row: 0 }

/** A stage's cell; a stage Flow does not draw sits at the start. */
export function stageCell(stage: TaskStatusEnum): GridCell {
  return STAGE_GRID[stage] ?? START
}
