import type { Project } from '@blacksmith/api'
import { getMyMembership } from '@blacksmith/common'

/**
 * True while an assigned member still owes this project its join
 * ceremony. Exported so the dashboard's "joinable" bucket and the
 * redirect below cannot disagree about who is mid-join.
 */
export function needsJoinCeremony(project: Project): boolean {
  const membership = getMyMembership(project)
  return !!membership && !membership.is_owner && !membership.onboarding_completed_at
}
