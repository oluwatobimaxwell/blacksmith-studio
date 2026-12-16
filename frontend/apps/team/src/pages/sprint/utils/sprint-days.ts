import type { SprintTimeline } from '@/shared/utils'

/** Days the sprint has left after today, none once its last day has come. */
export function daysLeft({ totalDays, currentDay }: Pick<SprintTimeline, 'totalDays' | 'currentDay'>): number {
  return Math.max(0, totalDays - (currentDay ?? 1))
}
