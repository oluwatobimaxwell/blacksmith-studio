import { useNavigate } from 'react-router-dom'
import { useColorMode } from '@chakra-ui/react'
import { useAuth } from '@blacksmith/auth'
import { useDisclosure } from '@blacksmith/ui-kit'
import type { WorkspaceRole } from '../../hooks'
import { useSignOut } from '../../sign-out'
import type { AccountSwitcherProps } from '../account-switcher'
import type { AccountLink, AccountLinkGroup } from '../types'
import { workspaceSubtitle } from '../utils'

export interface WorkspaceAccountSwitcherInput {
  workspaceId: string | undefined
  workspaces: { id: string; name: string; kind?: string }[]
  /** What the caller is in the current workspace. */
  role: WorkspaceRole
  /** The workspace's own pages, by group, as this person may see them. */
  workspaceLinks: AccountLinkGroup[]
  /** Where picking another workspace lands. */
  workspaceHomePath: (workspaceId: string) => string
  /** The app's own rows: portfolio, account settings, help. */
  accountLinks: AccountLink[]
}

/** Everything the sidebar's account and workspace switcher shows, and
 *  what each row does, from what the app knows about the caller. */
export function useWorkspaceAccountSwitcher({
  workspaceId,
  workspaces,
  role,
  workspaceHomePath,
  accountLinks,
  workspaceLinks,
}: WorkspaceAccountSwitcherInput) {
  const { user } = useAuth()
  const signOut = useSignOut()
  const navigate = useNavigate()
  const { setColorMode } = useColorMode()
  const createWorkspace = useDisclosure()

  const current = workspaces.find((w) => w.id === workspaceId)
  const switcher: Omit<AccountSwitcherProps, 'renderWorkspaceBadge'> = {
    email: user?.email ?? '',
    name: user?.displayName ?? undefined,
    photoUrl: user?.photoURL ?? undefined,
    workspace: current && { id: current.id, name: current.name, subtitle: workspaceSubtitle(current.kind, role) },
    workspaces: workspaces.map((w) => ({ id: w.id, name: w.name, subtitle: workspaceSubtitle(w.kind, null) })),
    onSelectWorkspace: (id) => navigate(workspaceHomePath(id)),
    onCreateWorkspace: createWorkspace.onOpen,
    links: [...workspaceLinks, { key: 'account', title: 'Account and help', links: accountLinks }],
    onColorModeChange: setColorMode,
    onLogout: signOut.ask,
  }

  return { switcher, createWorkspace, signOutDialog: signOut.dialog }
}
