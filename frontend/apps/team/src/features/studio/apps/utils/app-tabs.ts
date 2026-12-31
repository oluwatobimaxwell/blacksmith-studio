import type { AppManifest, AppSection, BuiltInPage, BuiltInTab, StudioKind } from '../types'
import { appIcon } from './app-icon'

/** One tab an app opens beside the chat, as the studio draws it. */
export interface AppTab {
  value: BuiltInPage
  label: string
  hint: string
  /** Where it sits in the launcher. */
  group: AppSection
  icon: ReturnType<typeof appIcon>
  shows: readonly StudioKind[]
  /** Opened only from somewhere else, never offered by the launcher or the "+" menu. */
  isUnlisted: boolean
  shortcut?: string
  repeats?: BuiltInTab['repeats']
  keepsLoaded?: boolean
}

/** The tabs an app adds: its own, then those it opens only from elsewhere, which show where it does. */
export function appTabsOf({ group, shows, adds, shortcut }: AppManifest): AppTab[] {
  const own = { label: group.label, hint: group.hint, icon: group.icon, builtIn: adds.tab.builtIn }
  return [own, ...(adds.hiddenTabs ?? [])].map((tab, index) => ({
    value: tab.builtIn.page,
    label: tab.label,
    hint: tab.hint,
    group: group.section,
    icon: appIcon(tab.icon),
    shows: shows.in,
    isUnlisted: index > 0,
    shortcut: index === 0 ? shortcut : undefined,
    repeats: tab.builtIn.repeats,
    keepsLoaded: tab.builtIn.keepsLoaded,
  }))
}
