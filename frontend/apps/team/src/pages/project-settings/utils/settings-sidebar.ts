import type { InnerSidebarLink } from '@/shared/components/studio-frame'
import type { SettingsSection } from './settings-sections'

/** The group a section with none of its own sits in. */
const DEFAULT_GROUP = 'Project'

/** The sections a project shows as its sidebar's links: by group, the danger zone in a group of its own with no
 *  heading, and each open on the pages under it too. */
export function settingsSidebarLinks(
  sections: SettingsSection[],
  hrefOf: (section: SettingsSection) => string,
): InnerSidebarLink[] {
  return sections.map((section) => ({
    to: hrefOf(section),
    label: section.label,
    icon: section.icon,
    group: section.danger ? undefined : (section.group ?? DEFAULT_GROUP),
    matchNested: true,
  }))
}

/** The sidebar's groups split by where they sit: those with a heading in its list, and the one without, the danger
 *  zone, at its foot. */
export function sidebarPlaces<T extends { title?: string }>(groups: T[]): { list: T[]; foot: T[] } {
  return { list: groups.filter((group) => group.title), foot: groups.filter((group) => !group.title) }
}
