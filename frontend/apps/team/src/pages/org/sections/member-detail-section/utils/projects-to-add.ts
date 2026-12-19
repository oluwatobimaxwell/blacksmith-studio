import type { MemberProject, Project } from '@blacksmith/api'

/** The workspace's projects they are not on yet, by name. */
export function projectsToAdd(workspaceProjects: readonly Project[], theirs: readonly MemberProject[]): Project[] {
  const on = new Set(theirs.map((project) => project.project_id))
  return workspaceProjects.filter((project) => !on.has(project.id)).sort((a, b) => a.name.localeCompare(b.name))
}
