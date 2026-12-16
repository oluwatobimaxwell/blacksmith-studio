/** ISO `YYYY-MM-DD` helpers. The `Date` objects here are interpreted
 *  in the user's local timezone — date pickers are about wall-clock
 *  dates, not instants, so we deliberately avoid `Date.toISOString()`
 *  (which converts to UTC and can shift the day). */

export function toIso(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function parseIso(value: string | null | undefined): Date | null {
  if (!value) return null
  const [y, m, d] = value.split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

/** "24 Oct 2026" for `2026-10-24`; empty when there is no date. */
export function formatIsoDate(value: string | null | undefined): string {
  const date = parseIso(value)
  return date ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

/** Returns 42 dates (6 weeks) starting from the Sunday on or before
 *  the 1st of the given month. Stable grid size avoids layout jumps
 *  when navigating months. */
export function getCalendarDays(year: number, month: number): Date[] {
  const firstOfMonth = new Date(year, month, 1)
  const start = new Date(year, month, 1 - firstOfMonth.getDay())
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return d
  })
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(date.getDate() + days)
  return next
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export function formatMonthHeader(year: number, month: number): string {
  return `${MONTHS[month]} ${year}`
}

/** Single-letter day-of-week labels, Sunday-first. */
export const DOW_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const
