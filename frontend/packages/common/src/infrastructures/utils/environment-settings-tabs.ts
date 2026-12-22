import type { UnderlineTab } from '@blacksmith/ui-kit'

export type EnvironmentSettingsTab = 'general' | 'configuration' | 'danger'

/** An environment's Settings, a tab each: its name, branch and type, how it is configured, and removing it. */
export const ENVIRONMENT_SETTINGS_TABS: readonly UnderlineTab<EnvironmentSettingsTab>[] = [
  { value: 'general', label: 'General' },
  { value: 'configuration', label: 'Configuration' },
  { value: 'danger', label: 'Danger zone' },
]

/** The tab the address asks for, or the first. */
export function environmentSettingsTab(value: string): EnvironmentSettingsTab {
  return ENVIRONMENT_SETTINGS_TABS.find((tab) => tab.value === value)?.value ?? 'general'
}
