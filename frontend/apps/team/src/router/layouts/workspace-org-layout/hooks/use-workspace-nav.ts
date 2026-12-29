import { useMemo } from 'react'
import type { WorkspaceNavSection } from '@blacksmith/common'
import { useVisibleOrgSections } from '@/pages/org/hooks/use-visible-org-sections'
import { orgMenuPages } from '@/pages/org/utils/org-menu-pages'
import { WORKSPACE_GROUP } from '@/pages/org/utils/sections'
import { workspaceNavItems } from '@/pages/org/utils/workspace-nav-items'

/** The workspace's own pages in its sidebar, as this person may see them. Its settings and billing are in the
 *  account menu. */
export function useWorkspaceNav(): WorkspaceNavSection[] {
  const { workspaceId, sections } = useVisibleOrgSections()
  return useMemo(
    () => [{ flushTop: true, items: workspaceNavItems(orgMenuPages(sections, WORKSPACE_GROUP, workspaceId)) }],
    [sections, workspaceId],
  )
}
