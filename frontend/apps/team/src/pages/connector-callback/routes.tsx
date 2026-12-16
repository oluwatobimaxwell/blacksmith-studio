import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const ConnectorCallbackPage = lazy(() => import('./connector-callback'))

export const connectorCallbackRoutes: RouteObject[] = [
  { path: Path.ConnectorCallback, element: <ConnectorCallbackPage /> },
]
