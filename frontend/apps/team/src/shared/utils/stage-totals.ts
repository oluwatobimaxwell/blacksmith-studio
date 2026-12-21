import type { StatusShare } from './status-breakdown'

/** The sprint's tasks counted: how many are done, of how many. */
export function stageTotals(stages: StatusShare[]): { done: number; total: number } {
  return {
    done: stages.find((stage) => stage.id === 'done')?.value ?? 0,
    total: stages.reduce((sum, stage) => sum + stage.value, 0),
  }
}
