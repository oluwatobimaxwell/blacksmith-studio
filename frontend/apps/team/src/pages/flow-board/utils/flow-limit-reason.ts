import type { FlowLimit } from '@blacksmith/api'
import { teamShare } from '@/features/flow'

/** Where a stage's limit comes from, in a sentence: the team, a number somebody fixed, or the workspace's sandboxes. */
export function flowLimitReason(limit: FlowLimit): string {
  const set = limit.fixed ? `Fixed at ${limit.wanted} in the project's settings.` : `${teamShare(limit)}.`
  if (limit.sandboxes === null) return set
  return `${set} Held to ${limit.sandboxes}, the agent computers this workspace may run at once.`
}
