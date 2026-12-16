import { History, KeyRound, LayoutDashboard, Settings, type LucideIcon } from 'lucide-react'

/** The sidebar's groups, in order: what the environment is doing, and how it is set up. Its servers, what it runs on,
 *  sit apart at the sidebar's foot. */
export const ENVIRONMENT_SECTION_GROUPS = ['Activity', 'Configure'] as const

/** Where an environment's Servers page sits under its own address. */
export const SERVERS_SEGMENT = 'servers'

/** Where a page sits in the sidebar. */
export type EnvironmentSectionGroup = (typeof ENVIRONMENT_SECTION_GROUPS)[number]

/** One of an environment's own pages: its place in the address, its name, its icon, and its group. */
export interface EnvironmentSection {
  segment: string
  label: string
  icon: LucideIcon
  group: EnvironmentSectionGroup
}

export const ENVIRONMENT_SECTIONS: readonly EnvironmentSection[] = [
  { segment: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Activity' },
  { segment: 'deployments', label: 'Deployments', icon: History, group: 'Activity' },
  { segment: 'variables', label: 'Variables', icon: KeyRound, group: 'Configure' },
  { segment: 'settings', label: 'Settings', icon: Settings, group: 'Configure' },
]

/** An environment's own address, under the section's. */
export function environmentHref(sectionHref: string, environmentId: string): string {
  return `${sectionHref}/${environmentId}`
}

/** The address of one of an environment's pages, under its own. */
export function environmentSectionHref(environmentHref: string, segment: string): string {
  return `${environmentHref}/${segment}`
}

/** The environment, page and item (a deploy or a server) the address names under the section's own,
 *  `<base>/<id>/<segment>/<item>`. */
export function environmentPlace(
  pathname: string,
  base: string,
): { environmentId: string; segment: string; itemId: string } {
  const [environmentId = '', segment = '', itemId = ''] = pathname.startsWith(base)
    ? pathname.slice(base.length).split('/').filter(Boolean)
    : []
  return { environmentId, segment, itemId }
}
