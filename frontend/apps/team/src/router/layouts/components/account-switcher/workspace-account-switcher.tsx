import { AccountSwitcher } from '@blacksmith/common'
import { SignOutDialog } from '@blacksmith/common/sign-out'
import { CreateWorkspaceDrawer } from '@/shared/components/create-workspace-drawer'
import { OrgAlertDot } from './components/org-alert-dot'
import { useWorkspaceAccountSwitcher } from './hooks/use-workspace-account-switcher'

/** The foot of every sidebar and rail, or a top bar's right corner: the workspace you are in and your account, with
 *  every other workspace one hover away. `isCollapsed` draws it as its mark alone, for a rail; `isInTopBar` as your
 *  picture, opening down. */
export function WorkspaceAccountSwitcher({ isCollapsed, isInTopBar }: { isCollapsed?: boolean; isInTopBar?: boolean }) {
  const { switcher, createWorkspace, signOutDialog } = useWorkspaceAccountSwitcher()
  return (
    <>
      <AccountSwitcher
        {...switcher}
        isCollapsed={isCollapsed}
        isInTopBar={isInTopBar}
        renderWorkspaceBadge={(id) => <OrgAlertDot workspaceId={id} />}
      />
      <CreateWorkspaceDrawer isOpen={createWorkspace.isOpen} onClose={createWorkspace.onClose} />
      <SignOutDialog {...signOutDialog} />
    </>
  )
}
