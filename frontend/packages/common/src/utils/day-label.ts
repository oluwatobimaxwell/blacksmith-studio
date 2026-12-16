import { isToday, isYesterday, parseISO } from 'date-fns'
import { formatDayDate } from './format-day-date'

/** A day as a list heads it: "Today", "Yesterday", then "Mon 16 Nov". */
export function dayLabel(iso: string): string {
  const day = parseISO(iso)
  if (isToday(day)) return 'Today'
  if (isYesterday(day)) return 'Yesterday'
  return formatDayDate(iso)
}
