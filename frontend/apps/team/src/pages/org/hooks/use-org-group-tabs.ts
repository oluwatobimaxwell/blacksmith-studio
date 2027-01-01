import { useMemo } from 'react'
import type { LucideIcon } from 'lucide-react'
import { buildPath } from '@/router/paths'
import { useVisibleOrgSections } from './use-visible-org-sections'

export interface OrgGroupTab {
  slug: string
  label: string
  icon: LucideIcon
  href: string
  /** Its heading in the settings modal's menu, when it has one. */
  railGroup?: string
}

/** One group of the workspace's sections as links, as this person may see them and named as their workspace names
 *  them: billing's first page "Credits" for a workspace that buys credits. */
export function useOrgGroupTabs(group: string): OrgGroupTab[] {
  const { workspaceId, sections } = useVisibleOrgSections()
  return useMemo(
    () =>
      sections
        .filter((section) => section.group === group)
        .map((section) => ({
          slug: section.slug,
          label: section.label,
          icon: section.icon,
          href: buildPath(section.path, { workspaceId }),
          railGroup: section.railGroup,
        })),
    [sections, group, workspaceId],
  )
}
