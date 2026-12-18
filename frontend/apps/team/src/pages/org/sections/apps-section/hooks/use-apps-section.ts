import { useAppHosting, useWorkspaceApps } from '@/api/hooks/apps'
import { appRows } from '../utils'
import { useAppActions } from './use-app-actions'
import { useAppUpload } from './use-app-upload'

/** The Apps page: the workspace's apps, by kind; whether this server runs uploaded apps; uploading one, and what can be
 *  done to those uploaded. */
export function useAppsSection(workspaceId: string) {
  const apps = useWorkspaceApps(workspaceId)
  const hosting = useAppHosting(workspaceId).data
  return {
    isLoading: apps.isLoading,
    ...appRows(apps.data ?? []),
    /** Why apps cannot be uploaded here; '' where they can, and while that is still being read. */
    hostingReason: hosting && !hosting.available ? hosting.reason : '',
    canUpload: Boolean(hosting?.available),
    upload: useAppUpload(workspaceId),
    actions: useAppActions(workspaceId),
  }
}
