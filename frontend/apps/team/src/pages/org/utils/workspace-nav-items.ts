import type { WorkspaceMenuPage } from '@blacksmith/common/account-switcher'
import type { WorkspaceNavItem } from '@blacksmith/common'

/** The sidebar's rows from the workspace's pages. */
export function workspaceNavItems(pages: WorkspaceMenuPage[]): WorkspaceNavItem[] {
  return pages.map((page) => ({
    key: page.key,
    label: page.label,
    icon: page.icon,
    to: page.href,
    ...(page.exact ? { activeMatch: 'exact' as const } : {}),
  }))
}
