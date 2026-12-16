import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const SprintsPage = lazy(() => import('./sprints'))

export const sprintsRoutes: RouteObject[] = [{ path: Path.Sprints, element: <SprintsPage />, handle: { fluid: true } }]
