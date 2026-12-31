import type { WorkProject } from '@blacksmith/api'

/** The projects whose name holds what was typed, in any case; all of them for nothing typed. */
export function projectsNamed(projects: WorkProject[], term: string): WorkProject[] {
  const wanted = term.trim().toLowerCase()
  return wanted ? projects.filter((project) => project.name.toLowerCase().includes(wanted)) : projects
}
