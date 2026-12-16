import { createElement } from 'react'
import { Layers, SlidersHorizontal, TriangleAlert } from 'lucide-react'
import type { UnderlineTab } from '@blacksmith/ui-kit'

export type EnvironmentSettingsTab = 'general' | 'configuration' | 'danger'

/** An environment's Settings, a tab each: its name, branch and type, how it is configured, and removing it. */
export const ENVIRONMENT_SETTINGS_TABS: readonly UnderlineTab<EnvironmentSettingsTab>[] = [
  { value: 'general', label: 'General', icon: createElement(SlidersHorizontal, { size: 14, 'aria-hidden': true }) },
  { value: 'configuration', label: 'Configuration', icon: createElement(Layers, { size: 14, 'aria-hidden': true }) },
  { value: 'danger', label: 'Danger zone', icon: createElement(TriangleAlert, { size: 14, 'aria-hidden': true }) },
]

/** The tab the address asks for, or the first. */
export function environmentSettingsTab(value: string): EnvironmentSettingsTab {
  return ENVIRONMENT_SETTINGS_TABS.find((tab) => tab.value === value)?.value ?? 'general'
}
