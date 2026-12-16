import { addDays, formatIsoDay, parseIsoDay } from './iso-day'

export interface HeatmapDay {
  date: string
  count: number
  /** After `endsOn`: drawn as an empty slot so the last week keeps its shape. */
  isAfterEnd: boolean
}

/** Whole weeks from `startsOn` (a Monday) through the week holding
 *  `endsOn`, each Monday first. */
export function buildHeatmapWeeks(
  startsOn: string,
  endsOn: string,
  counts: ReadonlyMap<string, number>,
): HeatmapDay[][] {
  const end = parseIsoDay(endsOn)
  const weeks: HeatmapDay[][] = []
  for (let monday = parseIsoDay(startsOn); monday <= end; monday = addDays(monday, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, offset) => {
        const time = addDays(monday, offset)
        const date = formatIsoDay(time)
        return { date, count: counts.get(date) ?? 0, isAfterEnd: time > end }
      }),
    )
  }
  return weeks
}
