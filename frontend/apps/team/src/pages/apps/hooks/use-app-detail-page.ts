import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCanBuildApps } from '@/features/app-builder'
import { appDetailOf } from '../utils'
import { useAppActions } from './use-app-actions'
import { useWorkspaceInstallations } from './use-workspace-installations'

/** One app's page: everything it shows of the app, what can be done to it, and the way back to the list once removed. */
export function useAppDetailPage() {
  const { appId = '' } = useParams<{ appId: string }>()
  const { workspaceId, isLoading, installations } = useWorkspaceInstallations()
  const navigate = useNavigate()
  const listPath = useBuildPath().build(Path.Apps)
  return {
    workspaceId,
    isLoading,
    app: useMemo(() => appDetailOf(installations, appId), [installations, appId]),
    actions: useAppActions(workspaceId),
    toList: () => navigate(listPath),
    canUpload: useCanBuildApps(workspaceId),
  }
}
