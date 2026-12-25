import type { TaskStatusEnum } from '@blacksmith/api'

interface GridCell {
  col: number
  row: number
}

/** Where each stage sits, as the path snakes down: Backlog, Plan and Specs along the top, Build on its own under them,
 *  Test, Deploy and Done along the bottom; Maintain beside Build, between Done that raises it and Build that fixes
 *  it. */
export const STAGE_GRID: Partial<Record<TaskStatusEnum, GridCell>> = {
  backlog: { col: 0, row: 0 },
  plan: { col: 1, row: 0 },
  specs: { col: 2, row: 0 },
  build: { col: 1, row: 1 },
  maintain: { col: 2, row: 1 },
  test: { col: 0, row: 2 },
  deploy: { col: 1, row: 2 },
  done: { col: 2, row: 2 },
}

const START: GridCell = { col: 0, row: 0 }

/** A stage's cell; a stage Flow does not draw sits at the start. */
export function stageCell(stage: TaskStatusEnum): GridCell {
  return STAGE_GRID[stage] ?? START
}
