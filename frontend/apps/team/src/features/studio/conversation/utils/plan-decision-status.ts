import type { BadgeIntent } from '@blacksmith/ui-kit'
import type { QuestionAnswer } from '@blacksmith/common'

/** How a plan stands on its card once decided: approved, sent back, or skipped. Null while nobody has decided. */
export function planDecisionStatus(decision: QuestionAnswer | null): { label: string; intent: BadgeIntent } | null {
  if (!decision) return null
  if (decision.isApproved) return { label: 'Approved', intent: 'success' }
  if (decision.note) return { label: 'Sent back', intent: 'warning' }
  return { label: 'Skipped', intent: 'neutral' }
}
