import { Center, Spinner } from '@chakra-ui/react'
import { Navigate, useLocation } from 'react-router-dom'
import { buildPath, Path } from '@/router/paths'
import { useAppWorkspaces, useResumeWorkspaceId } from '@blacksmith/common/hooks'

/**
 * Landing at `/` (or `/setup` from a stale bookmark). Sends an account
 * with no workspace of this app to set one up; otherwise resumes the
 * workspace they were last in, else their default one, and
 * Navigate-replaces to the workspace-scoped equivalent so the URL bar
 * reads canonically.
 */
export function WorkspaceRootRedirect() {
  const location = useLocation()
  const { workspaces, isLoading } = useAppWorkspaces()
  const workspaceId = useResumeWorkspaceId()

  if (isLoading) {
    return (
      <Center minH="screen">
        <Spinner size="md" />
      </Center>
    )
  }

  if (!workspaces.length) return <Navigate to={Path.WorkspaceSetup} replace />

  // A stale `/setup` bookmark meant a project's setup; anywhere else
  // opens on the workspace's overview.
  const target =
    buildPath(location.pathname === '/setup' ? Path.Setup : Path.Overview, { workspaceId }) +
    location.search +
    location.hash

  return <Navigate to={target} replace />
}
