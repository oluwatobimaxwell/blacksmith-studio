import type { SettingsRailLinkEntry } from '@blacksmith/ui-kit'
import type { OrgGroupTab } from '../../../hooks/use-org-group-tabs'

const DANGER_SLUG = 'settings-danger'

/** The workspace's settings as the modal's rail lists them: its settings, then its billing under a heading of its
 *  own, and its danger zone apart at the foot. */
export function workspaceSettingsEntries(settings: OrgGroupTab[], billing: OrgGroupTab[]): SettingsRailLinkEntry[] {
  return [
    ...settings.map((tab) => ({
      slug: tab.slug,
      label: tab.label,
      icon: tab.icon,
      href: tab.href,
      danger: tab.slug === DANGER_SLUG,
    })),
    ...billing.map((tab) => ({ slug: tab.slug, label: tab.label, icon: tab.icon, href: tab.href, group: 'Billing' })),
  ]
}
