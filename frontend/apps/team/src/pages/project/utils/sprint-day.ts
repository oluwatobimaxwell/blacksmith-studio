import type { SprintBurnup } from '@/shared/utils'

/** Where the sprint is in its days, "day 4 of 15", from its burn-up: the days it has done work up to. */
export function sprintDay(burnup: SprintBurnup | null): string {
  if (!burnup || burnup.days.length === 0) return ''
  const today = Math.max(1, burnup.done.filter((done) => done !== null).length)
  return `day ${Math.min(today, burnup.days.length)} of ${burnup.days.length}`
}
