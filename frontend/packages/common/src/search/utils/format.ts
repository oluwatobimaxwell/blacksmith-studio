import { differenceInDays, differenceInSeconds, format, intlFormatDistance, isValid, parseISO } from 'date-fns'
import type { SearchTrail } from '../../queries/search'

export function relativeTime(timestamp: string | undefined): string | null {
  if (!timestamp) return null
  const date = parseISO(timestamp)
  if (!isValid(date)) return null
  const now = new Date()
  if (differenceInSeconds(now, date) < 60) return 'now'
  if (differenceInDays(now, date) >= 7) return format(date, 'MMM d')
  return intlFormatDistance(date, now, { style: 'narrow' })
}

/**
 * The trail under a title, outermost first. The workspace is dropped
 * when a project is present — inside a project the workspace is
 * ambient, and three segments where two will do reads as filing
 * rather than as orientation.
 */
export function trailSegments(trail: SearchTrail): string[] {
  const segments: string[] = []
  if (trail.projectName) segments.push(trail.projectName)
  else if (trail.workspaceName) segments.push(trail.workspaceName)
  if (trail.parentLabel) segments.push(trail.parentLabel)
  return segments
}
