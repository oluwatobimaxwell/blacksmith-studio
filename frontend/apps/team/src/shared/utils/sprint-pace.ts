import type { SprintBurnup } from './sprint-burnup'

/** How far through the sprint is, in days and in work, each as a share from 0 to 1. */
export function sprintPace(burnup: SprintBurnup): { time: number; done: number } {
  const days = burnup.done.filter((done) => done !== null)
  const doneSoFar = days.length ? (days[days.length - 1] as number) : 0
  return {
    time: burnup.days.length ? Math.min(1, Math.max(1, days.length) / burnup.days.length) : 0,
    done: burnup.scope ? Math.min(1, doneSoFar / burnup.scope) : 0,
  }
}
