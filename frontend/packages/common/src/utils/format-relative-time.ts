import { formatDistanceToNowStrict, parseISO } from 'date-fns'

const JUST_NOW_MS = 60_000

/**
 * Human-readable elapsed time from an ISO 8601 timestamp. Returns ""
 * for unparseable input (and for null/undefined) so callers can pass
 * a nullable API field directly and render nothing instead of a
 * stray "Invalid Date" or crash.
 *
 *   under a minute ago → "just now" (never "0 seconds ago")
 *   "2026-05-08T..."   → "3 days ago"
 *   "garbage"          → ""
 *   null / undefined   → ""
 */
export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return ''
  const then = parseISO(iso)
  if (Number.isNaN(then.getTime())) return ''
  const elapsed = Date.now() - then.getTime()
  if (elapsed >= 0 && elapsed < JUST_NOW_MS) return 'just now'
  return formatDistanceToNowStrict(then, { addSuffix: true })
}
