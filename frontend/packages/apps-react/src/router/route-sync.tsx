import type { ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { useRouteSync } from './use-route-sync'

/** Round the app's pages, or its one component: keeps its route in step with Studio's tab. */
export function RouteSync({ children }: { children?: ReactNode }) {
  useRouteSync()
  return children ?? <Outlet />
}
