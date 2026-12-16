import type { MemberProject, Project } from '@blacksmith/api'

/** The workspace's projects they are not on yet, by name. */
export function projectsToAdd(all: readonly Project[], orgId: string, theirs: readonly MemberProject[]): Project[] {
  const on = new Set(theirs.map((project) => project.project_id))
  return all
    .filter((project) => project.organization === orgId && !on.has(project.id))
    .sort((a, b) => a.name.localeCompare(b.name))
}
