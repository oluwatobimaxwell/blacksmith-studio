import { useMemo } from 'react'
import { useMatches } from 'react-router-dom'
import { useProject } from '../../queries/projects'
import type { SearchScope } from '../../queries/search'
import { useAppWorkspaces } from '../../hooks'

interface RouteScope {
  workspaceId: string | undefined
  projectId: string | undefined
  projectName: string | undefined
  workspaceName: string | undefined
  /**
   * Derived, never chosen. Search is scoped to the project you have
   * open — so the fence follows the URL rather than a control, and
   * there is nothing on screen offering a reach the product does not
   * have. Shells mounted outside a project fall back to the
   * workspace; today none do.
   */
  scope: SearchScope
}

/**
 * Where the caller is, and therefore what they may search.
 *
 * `useParams` reads the closest route's params, and the palette is
 * mounted above every route so it can be opened from anywhere — which
 * leaves it with none. `useMatches` carries the accumulated params of
 * the deepest match, so the palette can still tell which workspace and
 * project it was opened from.
 *
 * Both ids come from the URL, which `WorkspaceAccessGate` has already
 * checked against the caller's memberships — so the fence the search
 * request carries is one they are known to be inside.
 */
export function useSearchScope(): RouteScope {
  const matches = useMatches()
  const params = (matches[matches.length - 1]?.params ?? {}) as {
    workspaceId?: string
    projectId?: string
  }
  const { workspaceId, projectId } = params
  const project = useProject(projectId)
  const { workspaces } = useAppWorkspaces()

  return useMemo(() => {
    const workspace = workspaces.find((candidate) => candidate.id === workspaceId)
    return {
      workspaceId,
      projectId,
      projectName: project.data?.name,
      workspaceName: workspace?.name,
      scope: projectId ? 'project' : 'workspace',
    }
  }, [workspaceId, projectId, project.data?.name, workspaces])
}
