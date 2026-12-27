import type { FlowAsked } from '@blacksmith/api'
import { TASK_STATUS_META } from '@/shared/utils'

/** Which of its agents Flow asked and at which stage: "Flow asked the tester · Test". */
export function flowAskedLine(flow: FlowAsked): string {
  const stage = TASK_STATUS_META[flow.stage as keyof typeof TASK_STATUS_META]?.label
  return [`Flow asked the ${flow.role || 'agent'}`, stage].filter(Boolean).join(' · ')
}
