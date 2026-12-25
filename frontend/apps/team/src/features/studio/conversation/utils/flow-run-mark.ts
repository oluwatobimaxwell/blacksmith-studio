import { Check, CircleDashed, Minus, X, type LucideIcon } from 'lucide-react'
import { FlowActionRunStatusEnum } from '@blacksmith/api'

/** How a stage action's run is marked in the chat: an icon and its colour, or a spinner while it works. */
export const FLOW_RUN_MARK: Record<FlowActionRunStatusEnum, { icon: LucideIcon | null; color: string }> = {
  [FlowActionRunStatusEnum.QUEUED]: { icon: CircleDashed, color: 'ink.faint' },
  [FlowActionRunStatusEnum.RUNNING]: { icon: null, color: 'ink.muted' },
  [FlowActionRunStatusEnum.DONE]: { icon: Check, color: 'success' },
  [FlowActionRunStatusEnum.FAILED]: { icon: X, color: 'danger' },
  [FlowActionRunStatusEnum.NOT_BUILT]: { icon: Minus, color: 'ink.faint' },
}
