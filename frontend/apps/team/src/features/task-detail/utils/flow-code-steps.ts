import type { TaskStatusEnum } from '@blacksmith/api'
import type { PipelineStep } from '@blacksmith/common'
import { FLOW_BEFORE_CODE } from './flow-stage-step'

/** A Flow ticket's code, beside its stages: its branch and pull request, once it has reached Build or has a branch. */
export function flowCodeSteps(steps: readonly PipelineStep[], status: TaskStatusEnum): PipelineStep[] {
  const code = steps.filter((step) => step.key === 'branch' || step.key === 'pr')
  const hasCode = code.some((step) => step.state !== 'todo' && step.state !== 'active' && step.state !== 'skipped')
  return FLOW_BEFORE_CODE.includes(status) && !hasCode ? [] : code
}
