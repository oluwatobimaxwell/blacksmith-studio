import type { FlowSettings, TaskStatusEnum } from '@blacksmith/api'
import type { FlowSwitchKey } from './flow-switches'

export type FlowLimitKey = Exclude<keyof FlowSettings, FlowSwitchKey>

/** The stages a limit can be fixed on, in the order work goes, with their settings field. */
export const FLOW_LIMIT_STAGES: readonly { stage: TaskStatusEnum; key: FlowLimitKey }[] = [
  { stage: 'plan', key: 'plan_limit' },
  { stage: 'specs', key: 'specs_limit' },
  { stage: 'build', key: 'build_limit' },
  { stage: 'review', key: 'review_limit' },
  { stage: 'test', key: 'test_limit' },
  { stage: 'deploy', key: 'deploy_limit' },
]
