import { dayLabel } from './day-label'

export interface DayGroup<T> {
  label: string
  items: T[]
}

/** Items already newest first, a group a day in the same order, each headed "Today", "Yesterday", then its date. */
export function groupByDay<T>(items: readonly T[], dateOf: (item: T) => string): DayGroup<T>[] {
  const days: DayGroup<T>[] = []
  for (const item of items) {
    const label = dayLabel(dateOf(item))
    const last = days[days.length - 1]
    if (last?.label === label) last.items.push(item)
    else days.push({ label, items: [item] })
  }
  return days
}
