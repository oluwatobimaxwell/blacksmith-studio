import type { PathWalk } from '../path-graph'

/** Where a count of steps lands, the walks taken in turn and over again: the walk, and how many of its steps are lit. */
export function walkAt(walks: PathWalk[], step: number): { walk: PathWalk; reached: number } {
  const total = walks.reduce((sum, w) => sum + w.stops.length, 0)
  let at = step % total
  for (const walk of walks) {
    if (at < walk.stops.length) return { walk, reached: at + 1 }
    at -= walk.stops.length
  }
  return { walk: walks[0]!, reached: 1 }
}
