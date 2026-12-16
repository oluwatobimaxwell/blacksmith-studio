import { differenceInCalendarDays, format, isSameMonth, isValid, parseISO } from 'date-fns'

/**
 * Render the start → end window of a sprint as a single short label
 * — e.g. "May 19 – May 30" or "May 26 – Jun 6" when the months differ.
 * Returns an empty string when either date is invalid.
 */
export function formatSprintDates(startIso: string, endIso: string): string {
  const start = parseISO(startIso)
  const end = parseISO(endIso)
  if (!isValid(start) || !isValid(end)) {
    return ''
  }
  const endPattern = isSameMonth(start, end) ? 'd' : 'MMM d'
  return `${format(start, 'MMM d')} – ${format(end, endPattern)}`
}

/**
 * Days between now and the given ISO date. Positive when the date is
 * in the future, negative when in the past. Returns 0 for today.
 */
export function daysFromNow(iso: string): number {
  const date = parseISO(iso)
  if (!isValid(date)) return 0
  return differenceInCalendarDays(date, new Date())
}
