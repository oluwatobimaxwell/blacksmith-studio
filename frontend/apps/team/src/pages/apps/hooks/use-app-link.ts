import { useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import type { AppsRouteState } from '../utils/apps-route-state'

/** Where an app's page is from the list: carrying the page Apps opened over, and that it came from the list. */
export function useAppLink() {
  const p = useBuildPath()
  const { state } = useLocation()
  return useCallback(
    (appId: string) => ({
      to: p.build(Path.AppDetail, { appId }),
      state: { ...((state ?? {}) as AppsRouteState), fromList: true } satisfies AppsRouteState,
    }),
    [p, state],
  )
}
