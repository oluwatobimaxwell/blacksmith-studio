import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useStudio } from '../root/use-studio'
import { startRoute } from './start-route'

/** Keeps Studio told the route the app is on, so its tab opens there again, and follows Studio when it opens the tab
 *  on another, by the frame's fragment. */
export function useRouteSync() {
  const studio = useStudio()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const route = pathname + search

  useEffect(() => {
    studio.saveRoute(route).catch(() => undefined)
  }, [studio, route])

  useEffect(() => {
    const follow = () => {
      const asked = startRoute()
      if (asked !== route) navigate(asked)
    }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [navigate, route])
}
