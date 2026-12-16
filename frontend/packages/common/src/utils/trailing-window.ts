import { format, subDays } from 'date-fns'

/** The `days` ending today, as inclusive ISO dates. */
export function trailingWindow(days: number, today = new Date()): { dateFrom: string; dateTo: string } {
  return { dateFrom: format(subDays(today, days - 1), 'yyyy-MM-dd'), dateTo: format(today, 'yyyy-MM-dd') }
}
