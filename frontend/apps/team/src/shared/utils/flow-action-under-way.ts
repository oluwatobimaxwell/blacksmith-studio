import { FlowActionRunStatusEnum, type FlowActionRun } from '@blacksmith/api'

const UNDER_WAY: readonly FlowActionRunStatusEnum[] = [FlowActionRunStatusEnum.QUEUED, FlowActionRunStatusEnum.RUNNING]

/** A stage action still to finish: queued, or running now. */
export function isFlowActionUnderWay(run: FlowActionRun): boolean {
  return UNDER_WAY.includes(run.status)
}
