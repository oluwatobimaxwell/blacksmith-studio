import type { Project, WorkProject } from '@blacksmith/api'

/** The reader's projects that are still going, in the work overview's order: most recently worked on first, as the
 *  Projects page lists them. Any it does not list (still being set up, or not read yet) come after, by name. */
export function recentProjects(projects: Project[], work: WorkProject[]): Project[] {
  const rank = new Map(work.map((row, index) => [row.id, index]))
  const place = (project: Project) => rank.get(project.id) ?? Number.MAX_SAFE_INTEGER
  return projects
    .filter((project) => project.status !== 'archived')
    .sort((a, b) => place(a) - place(b) || a.name.localeCompare(b.name))
}
