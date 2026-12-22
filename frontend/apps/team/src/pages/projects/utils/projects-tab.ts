import type { PageTab } from '@blacksmith/common/route-tabs'

/** Which projects the page lists: the ones in progress, or the ones put down. */
export type ProjectsTab = 'active' | 'archived'

export const PROJECTS_TABS: { value: ProjectsTab; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
]

/** The same, as the page head's tabs, each named by the slice it shows. */
export const PROJECTS_PAGE_TABS: PageTab[] = PROJECTS_TABS.map((tab) => ({ label: tab.label, href: tab.value }))
