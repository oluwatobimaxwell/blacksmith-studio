import type { ProjectApp } from '@blacksmith/api'
import type { OutsidePage, StudioPageEntry } from '../../screen/utils/studio-pages'
import type { StudioKind } from '../types'
import { OUTSIDE_APPS_SECTION } from './outside-apps-section'
import { outsideAppIcon } from './app-icon'
import { outsideTabLabel } from './outside-tab-label'

/** The tabs a project's outside apps add, one each, as the studio draws its own, all under Apps. */
export function outsideTabsOf(apps: readonly ProjectApp[]): StudioPageEntry[] {
  return apps.map(({ app, outside }) => ({
    value: app as OutsidePage,
    label: outsideTabLabel(outside),
    hint: outside.group.hint,
    group: OUTSIDE_APPS_SECTION,
    icon: outsideAppIcon(outside.group.icon, outside.profile.logo_url),
    shows: outside.shows_in as StudioKind[],
    isUnlisted: false,
  }))
}
