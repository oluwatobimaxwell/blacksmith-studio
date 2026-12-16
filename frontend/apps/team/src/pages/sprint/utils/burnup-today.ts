import type { SprintBurnup } from '@/shared/utils'

/** Where the burn-up stands today: the day, the tasks done by it, and how many an even pace would have done. None
 *  before the sprint's first day. */
export function burnupToday(burnup: SprintBurnup): { day: string; done: number; onPace: number } | null {
  const today = burnup.done.reduce<number>((last, value, index) => (value === null ? last : index), -1)
  if (today < 0) return null
  return { day: burnup.days[today] ?? '', done: burnup.done[today] ?? 0, onPace: Math.round(burnup.ideal[today] ?? 0) }
}
