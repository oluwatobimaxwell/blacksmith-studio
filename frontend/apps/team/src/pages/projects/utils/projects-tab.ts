/** Which projects the page lists: the ones in progress, or the ones put down. */
export type ProjectsTab = 'active' | 'archived'

export const PROJECTS_TABS: { value: ProjectsTab; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
]
