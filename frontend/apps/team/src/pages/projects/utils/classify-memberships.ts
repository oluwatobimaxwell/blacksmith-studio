import { needsJoinCeremony } from '@/router/layouts/project-layout/project-entry-redirect'
import type { Project } from '../types'

/**
 * Split the caller's projects into "needs a join ceremony" and
 * "already workable" buckets. A project is joinable when the caller
 * has a membership row but hasn't been marked as owner and hasn't
 * finished onboarding on it yet — the same predicate the project
 * layout gates on before redirecting into the join flow.
 */
export function classifyMemberships(projects: Project[]): { joinable: Project[]; hasWorkable: boolean } {
  const joinable: Project[] = []
  let hasWorkable = false
  for (const project of projects) {
    if (!project.my_membership) continue
    if (needsJoinCeremony(project)) {
      joinable.push(project)
      continue
    }
    hasWorkable = true
  }
  return { joinable, hasWorkable }
}
