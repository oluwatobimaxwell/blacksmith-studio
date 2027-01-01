import type { FlowLimit } from '@blacksmith/api'
import { teamShare } from '@/features/flow'

/** What a stage's limit is on Auto, and for Build what else holds it. */
export function flowLimitHelper(limit: FlowLimit | null | undefined): string {
  if (!limit) return 'Auto follows the size of the team.'
  const team = `Auto is ${limit.people * limit.per_person}: ${teamShare(limit)}.`
  if (limit.sandboxes === null) return team
  return `${team} Never more than ${limit.sandboxes}, the agent computers the workspace may run at once.`
}
