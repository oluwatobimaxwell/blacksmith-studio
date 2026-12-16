import pluralize from 'pluralize'
import type { OpenBySeverity } from '@blacksmith/api'
import { fixStep } from './finding-kinds'
import type { FixGroup } from './fix-groups'

export interface PostureGrade {
  letter: 'A' | 'B' | 'C' | 'D' | 'F'
  /** The kit colour the grade is drawn in. */
  tone: 'success' | 'warning' | 'danger'
  /** Why, in a sentence. */
  reason: string
  /** What raises it, in a sentence; at A, what keeps it there. */
  next: string
}

/** A grade from the worst thing open, so it moves the day the worst fix lands: A with nothing worse than low, B
 *  with medium, C with high, D with critical, F with three or more critical. */
export function postureGrade(open: OpenBySeverity, groups: readonly FixGroup[]): PostureGrade {
  const first = groups[0]
  const next = first ? `${fixStep(first)} is the biggest step up.` : ''
  if (open.critical >= 3)
    return { letter: 'F', tone: 'danger', reason: `${pluralize('critical issue', open.critical, true)} open`, next }
  if (open.critical)
    return { letter: 'D', tone: 'danger', reason: `${pluralize('critical issue', open.critical, true)} open`, next }
  if (open.high)
    return { letter: 'C', tone: 'warning', reason: `${pluralize('high issue', open.high, true)} open`, next }
  if (open.medium) return { letter: 'B', tone: 'warning', reason: 'Only medium and low issues open', next }
  return {
    letter: 'A',
    tone: 'success',
    reason: open.low ? 'Only low issues open' : 'Nothing open',
    next: 'Every push and every night is scanned, so a new issue shows up here.',
  }
}
