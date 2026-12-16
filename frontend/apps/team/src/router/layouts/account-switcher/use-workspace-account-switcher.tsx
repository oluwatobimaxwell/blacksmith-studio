import { toAccountLinks, useWorkspaceAccountSwitcher as useAccountSwitcher } from '@blacksmith/common/account-switcher'
import { buildPath, Path } from '@/router/paths'
import { useCurrentWorkspace, useWorkspaceManagement } from '@/shared/hooks'
import { useAccountMenuItems } from '../project-layout/account-menu/use-account-menu-items'
import { useWorkspaceMenuLinks } from './use-workspace-menu-links'

/** The shared account switcher, fed what this app knows about the caller: the workspace's own pages listed in it, as
 *  this person may see them. */
export function useWorkspaceAccountSwitcher() {
  const { workspaceId, workspaces } = useCurrentWorkspace()
  const { role } = useWorkspaceManagement(workspaceId)
  const accountItems = useAccountMenuItems()
  const workspaceLinks = useWorkspaceMenuLinks()

  return useAccountSwitcher({
    workspaceId,
    workspaces,
    role,
    workspaceHomePath: (id) => buildPath(Path.Overview, { workspaceId: id }),
    accountLinks: toAccountLinks(accountItems),
    workspaceLinks,
  })
}
