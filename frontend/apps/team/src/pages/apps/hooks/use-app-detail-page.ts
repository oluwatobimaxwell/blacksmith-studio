import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useCanBuildApps } from '@/features/app-builder'
import { appDetailOf } from '../utils'
import { useAppActions } from './use-app-actions'
import { useAppsNavigation } from './use-apps-navigation'
import { useWorkspaceInstallations } from './use-workspace-installations'

/** One app's page: everything it shows of the app, what can be done to it, and the way back to the list once removed. */
export function useAppDetailPage() {
  const { appId = '' } = useParams<{ appId: string }>()
  const { workspaceId, isLoading, installations } = useWorkspaceInstallations()
  return {
    workspaceId,
    isLoading,
    app: useMemo(() => appDetailOf(installations, appId), [installations, appId]),
    actions: useAppActions(workspaceId),
    toList: useAppsNavigation().toList,
    canUpload: useCanBuildApps(workspaceId),
  }
}
