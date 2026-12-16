import type { ProjectsTab } from './projects-tab'

/** What an empty list says: that nothing matches the search, that nothing is archived, or that there are no projects
 *  yet. */
export function projectsEmptyCopy(tab: ProjectsTab, search: string): { title: string; description: string } {
  if (search) return { title: 'No projects match', description: `Nothing here is called anything like “${search}”.` }
  if (tab === 'archived')
    return { title: 'No archived projects', description: 'Projects you archive rest here, with everything they hold.' }
  return { title: 'No projects yet', description: 'Projects started in this workspace appear here.' }
}
