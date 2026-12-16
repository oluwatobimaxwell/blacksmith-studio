import type { FixGroup } from './fix-groups'
import type { FixTab } from './fix-tabs'

/** The fix open in the drawer, and the tab it belongs to. */
export interface OpenedFix {
  group: FixGroup
  tab: FixTab
}

/** Whether `key` names the fix, or one of its findings, as a threat sent in the chat does. */
export const fixNames = (group: FixGroup, key: string) =>
  group.key === key || group.findings.some((finding) => finding.id === key)

/** The fix named by `key`, or by one of its findings as a threat sent in the chat is, as read now: among the tab's
 *  fixes, wherever on the map; else among those left to fix, as a threat opened from the chat or a link is. Null once
 *  it is in neither, as a fix that was muted is. */
export function openedFix(
  tabGroups: readonly FixGroup[],
  openGroups: readonly FixGroup[],
  tab: FixTab,
  key: string,
): OpenedFix | null {
  if (!key) return null
  const inTab = tabGroups.find((group) => fixNames(group, key))
  if (inTab) return { group: inTab, tab }
  const open = openGroups.find((group) => fixNames(group, key))
  return open ? { group: open, tab: 'open' } : null
}
