import { Navigate } from 'react-router-dom'
import { RouteOutlet } from '@blacksmith/common/route-outlet'
import { OtherAppRedirect } from '@blacksmith/common/workspace-app'
import { ShellSkeleton } from '@ui-kit/organisms'
import { usePublishToasts } from '@/features/app-builder'
import { buildPath, Path } from '@/router/paths'
import { useCurrentWorkspace, useRememberWorkspace, useResumeWorkspaceId } from '@blacksmith/common/hooks'

/**
 * Guards every workspace-scoped route. A workspace of the other app
 * opens in the other app. When the URL's `:workspaceId`
 * doesn't resolve to a workspace the caller can reach — either the
 * id is stale, they were removed from the org, or someone shared a
 * link to an org they've never had access to — bounce them to their
 * default workspace instead of leaving them staring at a blank
 * surface or an error boundary.
 *
 * Runs after `useMe()` resolves so a mid-load redirect against stale
 * data can't happen. A caller with no workspace of this app goes to
 * set one up.
 */
export function WorkspaceAccessGate() {
  const { workspaceId, workspace, elsewhere, isLoading } = useCurrentWorkspace()
  const defaultWorkspaceId = useResumeWorkspaceId()
  // Only once it is known to be theirs, so a dead link is never what
  // they come back to.
  useRememberWorkspace(workspace?.id)
  // Wherever they are in it, whoever pressed Publish hears how it went.
  usePublishToasts(workspace?.id ?? '')

  if (isLoading) return <ShellSkeleton />

  // No `:workspaceId` matched from the URL → gate is a no-op.
  if (!workspaceId) return <RouteOutlet fallback={<ShellSkeleton />} />

  // URL points at a workspace the caller can reach → let them in.
  if (workspace) return <RouteOutlet fallback={<ShellSkeleton />} />

  // Theirs, but it lives in the other app: open it there, on the
  // project the URL names when it names one.
  if (elsewhere) return <OtherAppRedirect />

  if (defaultWorkspaceId) {
    return <Navigate to={buildPath(Path.Overview, { workspaceId: defaultWorkspaceId })} replace />
  }

  // No workspace of this app: they set one up.
  return <Navigate to={Path.WorkspaceSetup} replace />
}
