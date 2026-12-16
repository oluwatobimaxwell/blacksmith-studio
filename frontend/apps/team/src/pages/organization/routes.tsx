import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const OrganizationPage = lazy(() => import('./organization'))

export const organizationRoutes: RouteObject[] = [{ path: Path.Organization, element: <OrganizationPage /> }]
