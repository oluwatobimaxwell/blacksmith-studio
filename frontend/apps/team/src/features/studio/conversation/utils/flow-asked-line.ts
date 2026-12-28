import type { FlowAsked } from '@blacksmith/api'
import { flowStageLabel } from './flow-stage-label'

/** Which of its agents Flow asked and at which stage: "Flow asked the tester · Test". */
export function flowAskedLine(flow: FlowAsked): string {
  return [`Flow asked the ${flow.role || 'agent'}`, flowStageLabel(flow.stage)].filter(Boolean).join(' · ')
}
