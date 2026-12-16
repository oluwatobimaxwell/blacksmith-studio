import type { WorkspaceMenuPage } from '@blacksmith/common/account-switcher'
import { buildPath, Path } from '@/router/paths'
import type { OrgSection } from './sections'

/** The sections of one group as links in this workspace; the overview, the workspace's root, is current on itself
 *  alone. */
export function orgMenuPages(sections: OrgSection[], group: string, workspaceId: string): WorkspaceMenuPage[] {
  return sections
    .filter((section) => section.group === group)
    .map((section) => ({
      key: section.slug,
      label: section.label,
      icon: section.icon,
      href: buildPath(section.path, { workspaceId }),
      exact: section.path === Path.Overview,
    }))
}
