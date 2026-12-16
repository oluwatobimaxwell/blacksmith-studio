import { format, isValid, parseISO } from 'date-fns'

/** "10:07 AM", or '' for a time that is missing or unreadable. */
export function timeOfDay(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = parseISO(iso)
  return isValid(date) ? format(date, 'h:mm a') : ''
}
