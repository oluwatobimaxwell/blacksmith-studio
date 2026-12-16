import type { PathWalk } from '../path-graph'

/** How long the walk holds on each step. */
export const STEP_MS = 2400

/** How many steps it takes to walk every way once. */
export function playSteps(walks: PathWalk[]): number {
  return walks.reduce((sum, w) => sum + w.stops.length, 0)
}

/** How long one play of every way takes, in milliseconds. */
export function playMs(walks: PathWalk[]): number {
  return playSteps(walks) * STEP_MS
}
