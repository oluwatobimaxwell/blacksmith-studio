import { useWorkspaceApps } from '@/api/hooks/apps'
import { useCurrentWorkspace } from '@/shared/hooks'

/** The workspace's app installations, and the workspace they are in. */
export function useWorkspaceInstallations() {
  const workspaceId = useCurrentWorkspace().workspaceId ?? ''
  const apps = useWorkspaceApps(workspaceId)
  return { workspaceId, isLoading: apps.isLoading, installations: apps.data ?? [] }
}
