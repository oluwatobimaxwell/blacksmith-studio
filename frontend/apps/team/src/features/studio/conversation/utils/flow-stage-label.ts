import { TASK_STATUS_META } from '@/shared/utils'

/** A Flow stage's name as the board shows it, or undefined for a stage it does not know. */
export function flowStageLabel(stage: string): string | undefined {
  return TASK_STATUS_META[stage as keyof typeof TASK_STATUS_META]?.label
}

/** A stage's name to show, "Deploy", or the stage as it is for one no status names. */
export function flowStageName(stage: string): string {
  return flowStageLabel(stage) ?? stage
}
