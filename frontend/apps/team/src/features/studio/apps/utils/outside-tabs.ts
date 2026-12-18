import type { ProjectApp } from '@blacksmith/api'
import type { OutsidePage, StudioPageEntry } from '../../screen/utils/studio-pages'
import type { AppSection, StudioKind } from '../types'
import { outsideAppIcon } from './app-icon'

/** The tabs a project's outside apps add, one each, as the studio draws its own. */
export function outsideTabsOf(apps: readonly ProjectApp[]): StudioPageEntry[] {
  return apps.map(({ app, outside }) => ({
    value: app as OutsidePage,
    label: outside.group.label,
    hint: outside.group.hint,
    group: outside.group.section as AppSection,
    icon: outsideAppIcon(outside.group.icon),
    shows: outside.shows_in as StudioKind[],
    isUnlisted: false,
  }))
}
