import type { FlowLimit } from '@blacksmith/api'
import { teamShare } from '@/features/flow'

/** What a stage's limit is when left empty, and for Build what else holds it. */
export function flowLimitHelper(limit: FlowLimit | null | undefined): string {
  if (!limit) return 'Left empty, the team sets it.'
  const team = `Left empty, it is ${limit.people * limit.per_person}: ${teamShare(limit)}.`
  if (limit.sandboxes === null) return team
  return `${team} Never more than ${limit.sandboxes}, the sandboxes this workspace may run at once.`
}
