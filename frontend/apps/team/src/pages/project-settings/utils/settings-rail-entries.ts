import type { SettingsRailEntry } from '@blacksmith/ui-kit'
import type { SettingsSection } from './settings-sections'

/** The sections a project shows as the settings list's entries, each open on the pages under it too. */
export function settingsRailEntries(
  sections: SettingsSection[],
  hrefOf: (section: SettingsSection) => string,
): SettingsRailEntry[] {
  return sections.map((section) => ({
    slug: section.slug,
    label: section.label,
    icon: section.icon,
    group: section.group,
    danger: section.danger,
    href: hrefOf(section),
    matchNested: true,
  }))
}
