import { useWorkspaceApps } from '@/api/hooks/apps'
import { appRows } from '../utils'

/** The Apps page: the workspace's apps, by kind. */
export function useAppsSection(workspaceId: string) {
  const apps = useWorkspaceApps(workspaceId)
  return { isLoading: apps.isLoading, ...appRows(apps.data ?? []) }
}
