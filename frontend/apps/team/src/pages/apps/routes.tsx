import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { OrgSectionGate } from '@/pages/org'
import { Path } from '@/router/paths'

const AppsPage = lazy(() => import('./apps'))
const AppDetailPage = lazy(() => import('./app-detail'))

/** The workspace's Apps page and each app's own, for those who can manage its apps. */
export const appsRoutes: RouteObject[] = [
  {
    path: Path.Apps,
    element: (
      <OrgSectionGate slug="apps">
        <AppsPage />
      </OrgSectionGate>
    ),
  },
  {
    path: Path.AppDetail,
    element: (
      <OrgSectionGate slug="apps">
        <AppDetailPage />
      </OrgSectionGate>
    ),
  },
]
