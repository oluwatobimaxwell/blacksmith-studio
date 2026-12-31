import type { ProjectApp } from '@blacksmith/api'
import type { AppTabName } from '@/stores'
import type { OutsidePage, StudioPageEntry } from '../../screen/utils/studio-pages'
import type { StudioKind } from '../types'
import { outsideAppIcon } from './app-icon'
import { OUTSIDE_APPS_SECTION } from './outside-apps-section'
import { outsideTabLabel } from './outside-tab-label'

/** Each app's tab as listed, its name, icon and logo, by its page, to keep for drawing it before the apps load again. */
export function appTabNamesOf(apps: readonly ProjectApp[]): Record<string, AppTabName> {
  return Object.fromEntries(
    apps.map(({ app, outside }) => [
      app,
      { label: outsideTabLabel(outside), icon: outside.group.icon, logoUrl: outside.profile.logo_url },
    ]),
  )
}

/** Whether two sets of kept names say the same, so keeping them again writes nothing. */
export function sameAppTabNames(a: Readonly<Record<string, AppTabName>>, b: Readonly<Record<string, AppTabName>>) {
  return JSON.stringify(a) === JSON.stringify(b)
}

/** The tabs of the apps as last listed, from their kept names, while the project's apps load, for this kind of chat. */
export function keptAppTabsOf(names: Readonly<Record<string, AppTabName>>, kind: StudioKind): StudioPageEntry[] {
  return Object.entries(names).map(([page, { label, icon, logoUrl }]) => ({
    value: page as OutsidePage,
    label,
    hint: '',
    group: OUTSIDE_APPS_SECTION,
    icon: outsideAppIcon(icon, logoUrl),
    shows: [kind],
    isUnlisted: false,
  }))
}
