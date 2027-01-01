import pluralize from 'pluralize'
import { FlowActionRunStatusEnum, type FlowActionRun } from '@blacksmith/api'
import type { ChatCardStatusProps } from '@blacksmith/ui-kit'
import { isFlowActionUnderWay } from '@/shared/utils'

/** How a move's stage actions stand, for its line: those that failed, those still to run, or nothing once all ran. */
export function flowMoveStatus(runs: readonly FlowActionRun[]): ChatCardStatusProps | null {
  const failed = runs.filter((run) => run.status === FlowActionRunStatusEnum.FAILED).length
  if (failed) return { label: `${pluralize('action', failed, true)} failed`, intent: 'danger' }
  const waiting = runs.filter(isFlowActionUnderWay).length
  return waiting ? { label: `${waiting} to run`, isWorking: true } : null
}
