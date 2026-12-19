import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { workspaceMenuGroups, type AccountLinkGroup } from '@blacksmith/common/account-switcher'
import { useOrgGroupTabs } from '@/pages/org/hooks/use-org-group-tabs'
import { useOrgSettingsTabs } from '@/pages/org/hooks/use-org-settings-tabs'
import { useVisibleOrgSections } from '@/pages/org/hooks/use-visible-org-sections'
import { orgMenuPages } from '@/pages/org/utils/org-menu-pages'
import { BILLING_GROUP, MENU_GROUP, WORKSPACE_GROUP } from '@/pages/org/utils/sections'
import { workspaceMenuRows } from '@/pages/org/utils/workspace-menu-rows'
import { useOpenPage } from '@/shared/hooks/use-open-page'

/** The workspace in the account menu, as this person may see it: its home, to get back to from anywhere, its members,
 *  its full-screen Apps page, then a row for each part of its settings modal (billing, settings). Its other pages are in the sidebar. */
export function useWorkspaceMenuLinks(): AccountLinkGroup[] {
  const open = useOpenPage()
  const { pathname } = useLocation()
  const { workspaceId, sections } = useVisibleOrgSections()
  const settings = useOrgSettingsTabs()
  const billing = useOrgGroupTabs(BILLING_GROUP)

  return useMemo(() => {
    if (!workspaceId) return []
    const rows = workspaceMenuRows(
      orgMenuPages(sections, WORKSPACE_GROUP, workspaceId),
      orgMenuPages(sections, MENU_GROUP, workspaceId),
      settings,
      billing,
    )
    // The settings modal opens over this page; the home as a page.
    return workspaceMenuGroups({ ...rows, pathname, navigate: open })
  }, [workspaceId, sections, settings, billing, open, pathname])
}
