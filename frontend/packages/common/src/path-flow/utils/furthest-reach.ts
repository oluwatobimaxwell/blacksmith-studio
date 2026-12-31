import type { PathWalk, StopOnWalk } from '../path-graph'

/** The furthest each stop's meter fills on any way down, for a path shown all lit at once. */
export function furthestReach(walks: PathWalk[]): Record<string, StopOnWalk> {
  const at: Record<string, StopOnWalk> = {}
  for (const walk of walks) {
    for (const [id, { reach = 0 }] of Object.entries(walk.at ?? {})) {
      at[id] = { reach: Math.max(reach, at[id]?.reach ?? 0) }
    }
  }
  return at
}
