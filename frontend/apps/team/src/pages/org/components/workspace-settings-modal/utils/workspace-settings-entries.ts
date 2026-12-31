import type { SettingsRailLinkEntry } from '@blacksmith/ui-kit'
import type { OrgGroupTab } from '../../../hooks/use-org-group-tabs'
import { BILLING_GROUP } from '../../../utils/sections'

/** The workspace's settings as the modal's rail lists them: the workspace and its people, then what its agents work
 *  with, then its billing, each under its heading. */
export function workspaceSettingsEntries(settings: OrgGroupTab[], billing: OrgGroupTab[]): SettingsRailLinkEntry[] {
  const entry = (tab: OrgGroupTab, group: string | undefined) => ({
    slug: tab.slug,
    label: tab.label,
    icon: tab.icon,
    href: tab.href,
    group,
  })
  return [...settings.map((tab) => entry(tab, tab.railGroup)), ...billing.map((tab) => entry(tab, BILLING_GROUP))]
}
