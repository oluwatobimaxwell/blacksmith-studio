import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import type { AppsRouteState } from '../utils/apps-route-state'

/** Moving through Apps: closing it, back to the page it opened over, and stepping back to its list from an app's page.
 *  Both step back through the history they came by, so the browser's own back agrees. */
export function useAppsNavigation() {
  const navigate = useNavigate()
  const state = (useLocation().state ?? null) as AppsRouteState | null
  const p = useBuildPath()
  const background = state?.backgroundLocation
  const fromList = Boolean(state?.fromList)
  const close = useCallback(() => {
    if (background) navigate(fromList ? -2 : -1)
    else navigate(p.build(Path.Overview))
  }, [background, fromList, navigate, p])
  const toList = useCallback(() => {
    if (fromList) navigate(-1)
    else navigate(p.build(Path.Apps), { state: { backgroundLocation: background } satisfies AppsRouteState })
  }, [background, fromList, navigate, p])
  return { close, toList }
}
