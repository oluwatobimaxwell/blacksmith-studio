import { CircleAlert, CircleCheck, CircleDashed, type LucideIcon } from 'lucide-react'
import type { ReviewState } from './review-steps'

/** How the review marks a step done, still to do, or skipped. */
export const REVIEW_STATE_LOOK: Record<ReviewState, { icon: LucideIcon; color: string; line: string }> = {
  done: { icon: CircleCheck, color: 'success', line: 'Done' },
  missing: { icon: CircleAlert, color: 'warning', line: 'Still to do' },
  skipped: { icon: CircleDashed, color: 'ink.faint', line: 'Skipped' },
}
