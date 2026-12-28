import type { LucideIcon } from 'lucide-react'
import { ArrowRight, Check, Hand, PenLine, Undo2 } from 'lucide-react'
import type { FlowStepTool } from '@blacksmith/common'

/** The icon of a Flow call's line in the chat, when it went through. */
export const FLOW_STEP_ICONS: Record<FlowStepTool, LucideIcon> = {
  write_ticket_draft: PenLine,
  approve_ticket_draft: Check,
  ask_for_draft_changes: Undo2,
  hand_ticket_back: Hand,
  set_task_status: ArrowRight,
}
