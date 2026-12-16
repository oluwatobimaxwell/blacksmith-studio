import type { Sprint } from '@blacksmith/api'
import { daysFromNow } from './format-sprint-dates'

/**
 * Short, human label for where a sprint sits in time — "4 days left",
 * "Starts tomorrow", "Wrap up overdue". Returns null for sprints
 * outside the active / planned window (no timing copy needed for
 * completed or archived rows).
 */
export function describeSprintTiming(sprint: Sprint): string | null {
  if (sprint.status === 'active') {
    const remaining = daysFromNow(sprint.end_date)
    if (remaining > 1) return `${remaining} days left`
    if (remaining === 1) return 'Ends tomorrow'
    if (remaining === 0) return 'Ends today'
    return 'Wrap-up overdue'
  }
  if (sprint.status === 'planned') {
    const until = daysFromNow(sprint.start_date)
    if (until > 1) return `Starts in ${until} days`
    if (until === 1) return 'Starts tomorrow'
    if (until === 0) return 'Starts today'
    return null
  }
  return null
}
