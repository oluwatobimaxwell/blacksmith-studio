import { useCallback } from 'react'
import { useLocation, useNavigate, type Location } from 'react-router-dom'

/**
 * State the app attaches when opening a route *over* the current page —
 * personal settings, project settings, the curriculum. Set by the
 * account menus and read only here.
 */
export interface OverlayRouteState {
  backgroundLocation?: Location
}

/**
 * Close an overlay route: step back if we were launched from somewhere,
 * otherwise land on `fallbackPath`.
 *
 * The reader half of the `backgroundLocation` convention lives here so
 * it has one home. Three pages had hand-written copies of this check,
 * each re-declaring the state shape, which meant changing the
 * convention required finding all of them.
 *
 * `'/'` is the default because it is the app's root redirect, and there
 * is no `Path` member for it — the route itself is a literal in
 * `router/routes.tsx`.
 */
export function useCloseOverlayRoute(fallbackPath: string = '/') {
  const navigate = useNavigate()
  const location = useLocation()
  const cameFromSomewhere = !!(location.state as OverlayRouteState | null)?.backgroundLocation

  return useCallback(() => {
    if (cameFromSomewhere) {
      navigate(-1)
      return
    }
    navigate(fallbackPath)
  }, [cameFromSomewhere, fallbackPath, navigate])
}
