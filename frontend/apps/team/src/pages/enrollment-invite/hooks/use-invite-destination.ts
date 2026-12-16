import { buildPath, Path } from '@/router/paths'

/** Where an accepted invite leads: the invited project, else the
 *  workspace. */
export function useInviteDestination() {
  return async (orgId: string | undefined, projectId: string | null | undefined) => {
    if (!orgId) return '/'
    if (projectId) return buildPath(Path.Project, { workspaceId: orgId, projectId })
    return buildPath(Path.Overview, orgId)
  }
}
