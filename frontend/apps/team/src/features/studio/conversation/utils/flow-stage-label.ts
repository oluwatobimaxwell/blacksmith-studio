import { TASK_STATUS_META } from '@/shared/utils'

/** A Flow stage's name as the board shows it, or undefined for a stage it does not know. */
export function flowStageLabel(stage: string): string | undefined {
  return TASK_STATUS_META[stage as keyof typeof TASK_STATUS_META]?.label
}
