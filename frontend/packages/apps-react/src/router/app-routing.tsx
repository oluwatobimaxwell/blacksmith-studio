import type { ComponentType, ReactNode } from 'react'
import { createMemoryRouter, MemoryRouter, RouterProvider, type RouteObject } from 'react-router-dom'
import { BoundaryForApp } from '../errors/boundary-for-app'
import { RouteError } from '../errors/route-error'
import type { ScreenErrorPageProps } from '../errors/screen-error-page-props'
import { RouteSync } from './route-sync'
import { startRoute } from './start-route'

/** The app inside its own router, on the route Studio opened it on: its pages, each loaded when it opens, or one
 *  component, as apps made before pages are. The router is in memory, as the frame's address is Studio's to set; it
 *  keeps Studio told where it is, and follows Studio to another route. A page that throws shows `errorPage` instead. */
export function appRouting(
  app: ComponentType | RouteObject[],
  errorPage: ComponentType<ScreenErrorPageProps>,
): ReactNode {
  if (!Array.isArray(app)) {
    const App = app
    return (
      <MemoryRouter initialEntries={[startRoute()]}>
        <RouteSync>
          <BoundaryForApp page={errorPage}>
            <App />
          </BoundaryForApp>
        </RouteSync>
      </MemoryRouter>
    )
  }
  const router = createMemoryRouter(
    [{ element: <RouteSync />, errorElement: <RouteError page={errorPage} />, children: app }],
    { initialEntries: [startRoute()] },
  )
  return <RouterProvider router={router} />
}
