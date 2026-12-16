import { useMemo } from 'react'
import { useMe } from '../queries/auth'

export type WorkspaceRole = 'owner' | 'admin' | 'instructor' | 'billing' | null

export interface WorkspaceManagement {
  /** The caller's manager role on this workspace, or null when they
   *  aren't a manager. */
  role: WorkspaceRole
  /** Any of owner / admin / instructor / billing. */
  isManager: boolean
  /** Just owner or admin — the top-tier roles that can change
   *  membership, plan, or workspace settings. */
  isAdmin: boolean
  /** True while `useMe()` is still resolving. Callers should hold
   *  admin-only affordances until this flips false so the UI doesn't
   *  flash them at non-managers. */
  isLoading: boolean
}

interface WorkspaceEntry {
  id?: string
  role?: string
}

/**
 * Reusable check: is the caller a manager (any role) of
 * `workspaceId`, and if so which role?
 *
 * Backed by `useMe().workspaces` — every workspace the caller
 * manages, including the default one auto-created on signup.
 * Anywhere the user app needs to gate an org-scoped affordance
 * (workspace-rail popup menu, admin menu items, org-level settings
 * routes) should read from here — one source of truth for
 * "am I a manager on this workspace?".
 */
export function useWorkspaceManagement(workspaceId: string | undefined): WorkspaceManagement {
  const meQuery = useMe()

  return useMemo<WorkspaceManagement>(() => {
    const isLoading = meQuery.isPending
    const empty: WorkspaceManagement = {
      role: null,
      isManager: false,
      isAdmin: false,
      isLoading,
    }
    if (!workspaceId || !meQuery.data) return empty

    const workspaces = (meQuery.data.workspaces ?? []) as WorkspaceEntry[]
    const entry = workspaces.find((w) => w?.id === workspaceId)
    if (!entry) return empty

    const role = normaliseRole(entry.role)
    return {
      role,
      isManager: role !== null,
      isAdmin: role === 'owner' || role === 'admin',
      isLoading,
    }
  }, [meQuery.data, meQuery.isPending, workspaceId])
}

function normaliseRole(role: string | undefined): WorkspaceRole {
  switch (role) {
    case 'owner':
    case 'admin':
    case 'instructor':
    case 'billing':
      return role
    default:
      return null
  }
}
