import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const HelpPage = lazy(() => import('./help'))

export const helpRoutes: RouteObject[] = [{ path: Path.Help, element: <HelpPage /> }]
