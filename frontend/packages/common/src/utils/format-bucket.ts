import type { GranularityEnum } from '@blacksmith/api'

export type Granularity = GranularityEnum

/** ISO 'YYYY-MM-DD' bucket start → a short axis/tooltip label whose
 *  precision follows the bucket width. `T00:00:00` forces local-time
 *  parsing so a date-only string doesn't shift a day across zones. */
export function formatBucketLabel(iso: string, granularity: Granularity): string {
  const date = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(date.getTime())) return iso
  if (granularity === 'month') {
    return date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
  }
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** How a single bucket's span reads in a tooltip ("Week of …"). */
export function bucketPrefix(granularity: Granularity): string {
  return granularity === 'week' ? 'Week of ' : ''
}
