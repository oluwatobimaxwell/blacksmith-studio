import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { uploadedAppRows } from '../utils'
import { useAppsNavigation } from './use-apps-navigation'
import { useWorkspaceInstallations } from './use-workspace-installations'

/** The modal Apps opens in, which stays while its list and its apps' pages change under it: what its bar says, and the
 *  ways out. `appName` is null on the list, and the app's id until the workspace's apps are read. */
export function useAppsOverlay() {
  const { appId } = useParams<{ appId: string }>()
  const { installations } = useWorkspaceInstallations()
  const { close, toList } = useAppsNavigation()
  const appName = useMemo(() => {
    if (!appId) return null
    return uploadedAppRows(installations).find((row) => row.key === appId)?.label ?? appId
  }, [appId, installations])
  return { title: appName ?? 'Apps', appName, close, toList }
}
