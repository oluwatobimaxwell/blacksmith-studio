import { Navigate, type RouteObject } from 'react-router-dom'
import { infrastructuresChatView } from './utils/infrastructures-chat-view'
import { INFRASTRUCTURE_PAGES, InfrastructuresIndex } from './utils/infrastructure-pages'

/** The Infrastructures section's pages, as children of wherever an app mounts it: each environment's own, opening on
 *  its overview. */
export const INFRASTRUCTURE_ROUTES: RouteObject[] = [
  { index: true, element: <InfrastructuresIndex /> },
  { path: ':environmentId', element: <Navigate to="overview" replace /> },
  ...INFRASTRUCTURE_PAGES.flatMap(({ segment, page: Page, item }): RouteObject[] => [
    { path: `:environmentId/${segment}`, handle: infrastructuresChatView(segment), element: <Page /> },
    ...(item
      ? [
          {
            path: `:environmentId/${segment}/:${item.param}`,
            handle: infrastructuresChatView(segment),
            element: <item.page />,
          },
        ]
      : []),
  ]),
  { path: ':environmentId/*', element: <Navigate to="overview" replace /> },
]
