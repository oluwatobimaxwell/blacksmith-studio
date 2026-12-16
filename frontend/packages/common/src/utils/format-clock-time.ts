import { format, parseISO } from 'date-fns'

/**
 * Clock-of-day formatter (24h, `HH:mm`). Accepts ISO strings, epoch
 * milliseconds, or a `Date`. Returns `""` for unparseable input so
 * callers render nothing rather than "Invalid Date".
 *
 *   "2026-05-14T14:32:00Z" → "14:32"
 *   1684072320000          → "14:32"
 *   "garbage"              → ""
 */
export function formatClockTime(input: string | number | Date): string {
  const date = typeof input === 'string' ? parseISO(input) : new Date(input)
  if (Number.isNaN(date.getTime())) return ''
  return format(date, 'HH:mm')
}
