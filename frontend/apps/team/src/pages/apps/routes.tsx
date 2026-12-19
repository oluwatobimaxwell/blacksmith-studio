import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import AppsLayout from './apps-layout'

const AppsPage = lazy(() => import('./apps'))
const AppDetailPage = lazy(() => import('./app-detail'))

/** The workspace's Apps: one modal, holding the list and each app's page, for those who can manage its apps. */
export const appsRoutes: RouteObject[] = [
  {
    path: Path.Apps,
    element: <AppsLayout />,
    children: [
      { index: true, element: <AppsPage /> },
      { path: Path.AppDetail, element: <AppDetailPage /> },
    ],
  },
]
