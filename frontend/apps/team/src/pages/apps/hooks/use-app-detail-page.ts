import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useCloseOverlayRoute } from '@/shared/hooks'
import { appDetailOf } from '../utils'
import { useAppActions } from './use-app-actions'
import { useWorkspaceInstallations } from './use-workspace-installations'

/** One app's page: everything it shows of the app, what can be done to it if uploaded, and the way back to the list. */
export function useAppDetailPage() {
  const { appId = '' } = useParams<{ appId: string }>()
  const { workspaceId, isLoading, installations } = useWorkspaceInstallations()
  const p = useBuildPath()
  return {
    isLoading,
    app: useMemo(() => appDetailOf(installations, appId), [installations, appId]),
    actions: useAppActions(workspaceId),
    back: useCloseOverlayRoute(p.build(Path.Apps)),
  }
}
