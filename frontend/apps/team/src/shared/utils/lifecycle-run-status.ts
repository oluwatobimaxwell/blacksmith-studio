import type { BadgeIntent } from '@blacksmith/ui-kit'
import { FlowActionRunStatusEnum } from '@blacksmith/api'

/** How a stage action's run reads on the ticket: its word and its colour. */
export const LIFECYCLE_RUN_STATUS: Record<FlowActionRunStatusEnum, { label: string; intent: BadgeIntent }> = {
  [FlowActionRunStatusEnum.QUEUED]: { label: 'Waiting', intent: 'neutral' },
  [FlowActionRunStatusEnum.RUNNING]: { label: 'Running', intent: 'primary' },
  [FlowActionRunStatusEnum.DONE]: { label: 'Done', intent: 'success' },
  [FlowActionRunStatusEnum.FAILED]: { label: 'Failed', intent: 'danger' },
  [FlowActionRunStatusEnum.NOT_BUILT]: { label: 'Not built yet', intent: 'neutral' },
}
