import type { FlowSettings, TaskStatusEnum } from '@blacksmith/api'

export type FlowLimitKey = Exclude<keyof FlowSettings, 'auto_pull'>

/** The stages a limit can be fixed on, in the order work goes, with their settings field. */
export const FLOW_LIMIT_STAGES: readonly { stage: TaskStatusEnum; key: FlowLimitKey }[] = [
  { stage: 'plan', key: 'plan_limit' },
  { stage: 'design', key: 'design_limit' },
  { stage: 'build', key: 'build_limit' },
  { stage: 'test', key: 'test_limit' },
  { stage: 'deploy', key: 'deploy_limit' },
]
