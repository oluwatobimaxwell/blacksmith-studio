import { SettingsRail, type SettingsRailEntry } from '@blacksmith/ui-kit'

/** The settings' sections down the left of the page, by group, the danger zone apart at the foot, the one open
 *  marked; a plain list in the page, not a sidebar. */
export function SettingsSectionsList({ entries }: { entries: SettingsRailEntry[] }) {
  return (
    <SettingsRail
      entries={entries}
      configurationLabel="Project"
      showSearch={false}
      bg="transparent"
      borderColor="transparent"
      width="200px"
    />
  )
}
