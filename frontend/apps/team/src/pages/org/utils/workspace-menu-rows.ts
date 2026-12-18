import { Settings, Wallet } from 'lucide-react'
import type { WorkspaceMenuFold, WorkspaceMenuPage } from '@blacksmith/common/account-switcher'
import type { OrgGroupTab } from '../hooks/use-org-group-tabs'

const OVERVIEW_SLUG = 'overview'
const MEMBERS_SLUG = 'members'

/** The account menu's rows for a workspace, one for each part of its settings modal so the two read alike without
 *  the menu listing every page: its home, its members, the pages only the menu opens (such as Apps), its billing
 *  (opening its first page) and its other settings (opening theirs). Only what this person may open. */
export function workspaceMenuRows(
  workspacePages: WorkspaceMenuPage[],
  menuPages: WorkspaceMenuPage[],
  settings: OrgGroupTab[],
  billing: OrgGroupTab[],
): { pages: WorkspaceMenuPage[]; folds: WorkspaceMenuFold[] } {
  const members = settings.find((tab) => tab.slug === MEMBERS_SLUG)
  return {
    pages: [
      ...workspacePages.filter((page) => page.key === OVERVIEW_SLUG),
      ...(members ? [{ key: members.slug, label: members.label, icon: members.icon, href: members.href }] : []),
      ...menuPages,
    ],
    folds: [
      { key: 'billing', label: 'Billing', icon: Wallet, tabs: billing },
      { key: 'settings', label: 'Settings', icon: Settings, tabs: settings.filter((tab) => tab.slug !== MEMBERS_SLUG) },
    ],
  }
}
