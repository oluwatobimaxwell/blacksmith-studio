import type { SprintTaskCounts } from '@blacksmith/api'

/** Every task the board draws: drafts and cancelled work left out, everyone's work counted. The view tabs show it, so
 *  it has to match what is on the board after switching to it. */
export function boardTaskCount(counts: SprintTaskCounts): number {
  return counts.total - counts.draft - counts.cancelled
}
