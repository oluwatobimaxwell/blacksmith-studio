import { useMemo } from 'react'
import { useAppHosting } from '@/api/hooks/apps'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useCloseOverlayRoute } from '@/shared/hooks'
import { uploadedAppRows } from '../utils'
import { useAppActions } from './use-app-actions'
import { useAppUpload } from './use-app-upload'
import { useWorkspaceInstallations } from './use-workspace-installations'

/** The Apps page: closing it, the apps the workspace added and where each opens, whether this server runs uploaded apps,
 *  uploading one, and what can be done to those uploaded. */
export function useAppsPage() {
  const { workspaceId, isLoading, installations } = useWorkspaceInstallations()
  const others = useMemo(() => uploadedAppRows(installations), [installations])
  const hosting = useAppHosting(workspaceId).data
  const p = useBuildPath()
  return {
    /** Back to the page it was opened over, or the workspace's overview when reached by its address. */
    close: useCloseOverlayRoute(p.build(Path.Overview)),
    isLoading,
    others,
    /** Why apps cannot be uploaded here; '' where they can, and while that is still being read. */
    hostingReason: hosting && !hosting.available ? hosting.reason : '',
    canUpload: Boolean(hosting?.available),
    upload: useAppUpload(workspaceId),
    actions: useAppActions(workspaceId),
  }
}
