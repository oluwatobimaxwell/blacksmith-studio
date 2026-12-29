import { AccountSwitcher } from '@blacksmith/common'
import { SignOutDialog } from '@blacksmith/common/sign-out'
import { CreateWorkspaceDrawer } from '@/shared/components/create-workspace-drawer'
import { OrgAlertDot } from './components/org-alert-dot'
import { useWorkspaceAccountSwitcher } from './hooks/use-workspace-account-switcher'

/** The foot of every sidebar and rail: the workspace you are in and your account,
 *  with every other workspace one hover away. `isCollapsed` draws it as its mark alone,
 *  for a rail, where there is no sidebar to say so. */
export function WorkspaceAccountSwitcher({ isCollapsed }: { isCollapsed?: boolean }) {
  const { switcher, createWorkspace, signOutDialog } = useWorkspaceAccountSwitcher()
  return (
    <>
      <AccountSwitcher
        {...switcher}
        isCollapsed={isCollapsed}
        renderWorkspaceBadge={(id) => <OrgAlertDot workspaceId={id} />}
      />
      <CreateWorkspaceDrawer isOpen={createWorkspace.isOpen} onClose={createWorkspace.onClose} />
      <SignOutDialog {...signOutDialog} />
    </>
  )
}
