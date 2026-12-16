import type { HeatmapDay } from './build-heatmap-weeks'
import { parseIsoDay } from './iso-day'

const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })

/** The month's short name over the first week that starts in it, and
 *  nothing over the rest. */
export function monthLabels(weeks: HeatmapDay[][]): (string | null)[] {
  return weeks.map(([monday]) => {
    if (!monday) return null
    const time = parseIsoDay(monday.date)
    return new Date(time).getUTCDate() <= 7 ? MONTH.format(time) : null
  })
}
