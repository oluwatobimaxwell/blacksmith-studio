import { differenceInDays, differenceInSeconds, format, intlFormatDistance, isValid, parseISO } from 'date-fns'
import type { RowHit } from '../types'

export function relativeTime(timestamp: string | undefined): string | null {
  if (!timestamp) return null
  const date = parseISO(timestamp)
  if (!isValid(date)) return null
  const now = new Date()
  if (differenceInSeconds(now, date) < 60) return 'now'
  if (differenceInDays(now, date) >= 7) return format(date, 'MMM d')
  return intlFormatDistance(date, now, { style: 'narrow' })
}

/** Where a hit lives and when it last moved, as the faint end of its row. */
export function hitPlace(hit: RowHit): string {
  return [hit.trail.parentLabel, relativeTime(hit.updatedAt)].filter(Boolean).join(' · ')
}
