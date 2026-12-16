import { differenceInCalendarDays, format, parseISO, subDays } from 'date-fns'

const iso = (date: Date) => format(date, 'yyyy-MM-dd')

/** The window of the same length that ends the day before `dateFrom`, to compare a window's figures against. */
export function previousWindow(dateFrom: string, dateTo: string): { dateFrom: string; dateTo: string } {
  const from = parseISO(dateFrom)
  const length = differenceInCalendarDays(parseISO(dateTo), from) + 1
  return { dateFrom: iso(subDays(from, length)), dateTo: iso(subDays(from, 1)) }
}
