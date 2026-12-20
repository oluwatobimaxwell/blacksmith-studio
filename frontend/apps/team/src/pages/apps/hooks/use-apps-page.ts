import { useMemo, useState } from 'react'
import { useDisclosure } from '@blacksmith/ui-kit'
import { useAppHosting } from '@/api/hooks/apps'
import { useCanBuildApps } from '@/features/app-builder'
import { appCategories, appsCount, uploadedAppRows } from '../utils'
import { useAppActions } from './use-app-actions'
import { useAppsBeingBuilt } from './use-apps-being-built'
import { useWorkspaceInstallations } from './use-workspace-installations'

/** The Apps list: searching the apps the workspace added and listing them by category, whether this server
 *  runs uploaded apps, the installer that adds one, the apps being built in Studio and the form that starts one, and
 *  what can be done to those uploaded. */
export function useAppsPage() {
  const { workspaceId, isLoading, installations } = useWorkspaceInstallations()
  const [query, setQuery] = useState('')
  const rows = useMemo(() => uploadedAppRows(installations), [installations])
  const categories = useMemo(() => appCategories(rows, query), [rows, query])
  const hosting = useAppHosting(workspaceId).data
  const installer = useDisclosure()
  const builder = useDisclosure()
  const canBuild = useCanBuildApps(workspaceId)
  return {
    workspaceId,
    isLoading,
    query,
    setQuery,
    categories,
    hasApps: rows.length > 0,
    count: appsCount(
      categories.reduce((sum, category) => sum + category.apps.length, 0),
      rows.length,
    ),
    /** Why apps cannot be uploaded here; '' where they can, and while that is still being read. */
    hostingReason: hosting && !hosting.available ? hosting.reason : '',
    canUpload: Boolean(hosting?.available),
    installer,
    canBuild,
    builder,
    beingBuilt: useAppsBeingBuilt(workspaceId, canBuild),
    actions: useAppActions(workspaceId),
  }
}
