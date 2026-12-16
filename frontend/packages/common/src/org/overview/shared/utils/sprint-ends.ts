import { differenceInCalendarDays } from 'date-fns'
import pluralize from 'pluralize'

/** When a sprint ends, from today: "ends in 4 days", "ends today" or "past its end". */
export function sprintEnds(endDate: string, now: Date = new Date()): string {
  const days = differenceInCalendarDays(new Date(endDate), now)
  if (days < 0) return 'past its end'
  if (days === 0) return 'ends today'
  return `ends in ${pluralize('day', days, true)}`
}
