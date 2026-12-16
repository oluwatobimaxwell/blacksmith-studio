import { differenceInCalendarDays, parseISO } from 'date-fns'
import { formatRelativeTime } from '@blacksmith/common'
import type { OpenPullRequest } from './open-pull-requests'
import type { VerdictTone } from './sprint-verdict'

/** Days a pull request may wait on someone before it is worth a look, and before it is trouble. */
const STALE_DAYS = 2
const STUCK_DAYS = 5

/** How long since a pull request last moved, and, for one waiting on a review or a change, how that stands: amber after
 *  two days, red after five. */
export function pullRequestWait(pr: OpenPullRequest, now: Date = new Date()): { text: string; tone?: VerdictTone } {
  const updated = pr.task.updated_at
  const text = formatRelativeTime(updated)
  if (pr.state !== 'review' && pr.state !== 'changes') return { text }
  const days = differenceInCalendarDays(now, parseISO(updated))
  return { text, tone: days >= STUCK_DAYS ? 'danger' : days >= STALE_DAYS ? 'warning' : undefined }
}
