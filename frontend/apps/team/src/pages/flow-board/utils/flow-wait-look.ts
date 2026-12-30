import { FlaskConical, Hand, Rocket, type LucideIcon } from 'lucide-react'
import type { FlowWaitReasonEnum } from '@blacksmith/api'

/** How each wait on the person reads in their list: what they are asked to do, its glyph and the colour it is tinted
 *  with. */
export const FLOW_WAIT_LOOK: Record<FlowWaitReasonEnum, { words: string; icon: LucideIcon; color: string }> = {
  needs_you: { words: 'Handed back to you', icon: Hand, color: 'warning' },
  qa: { words: 'Run its test cases', icon: FlaskConical, color: 'blue.400' },
  accept: { words: 'Ready to approve', icon: Rocket, color: 'success' },
}
