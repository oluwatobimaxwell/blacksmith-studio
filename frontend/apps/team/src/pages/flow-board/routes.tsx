import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const FlowBoardPage = lazy(() => import('./flow-board'))

export const flowBoardRoutes: RouteObject[] = [{ path: Path.FlowBoard, element: <FlowBoardPage /> }]
