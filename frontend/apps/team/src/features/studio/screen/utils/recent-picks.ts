import type { AddTabPicks } from '../hooks/use-add-tab-picks'

/** Whether there is anything to go back to: an artifact, a code chat or a sprint. */
export function hasRecentPicks(picks: AddTabPicks): boolean {
  return picks.artifacts.length > 0 || picks.codeChats.length > 0 || picks.sprints.length > 0
}
