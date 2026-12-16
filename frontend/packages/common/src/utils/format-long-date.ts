import { format, isValid, parseISO } from 'date-fns'

/** ISO date → "Aug 14, 2026". "" for a missing or unparseable input, so
 *  callers can concatenate without checking. */
export function formatLongDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = parseISO(iso)
  if (!isValid(date)) return ''
  return format(date, 'MMM d, yyyy')
}
