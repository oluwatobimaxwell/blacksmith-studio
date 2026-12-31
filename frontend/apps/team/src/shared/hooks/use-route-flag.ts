import { useMatches } from 'react-router-dom'

/** A flag a route sets in its handle: `hideRail` for a page that owns the whole screen, `isStudio` for the studio's
 *  own pages, `hasTopBar` for a workspace page under a top bar in place of the sidebar. */
export type RouteFlag = 'hideRail' | 'isStudio' | 'hasTopBar'

/** Whether any route matched for the page sets this flag in its handle. */
export function useRouteFlag(flag: RouteFlag): boolean {
  return useMatches().some(
    (match) => (match.handle as Partial<Record<RouteFlag, boolean>> | undefined)?.[flag] === true,
  )
}
