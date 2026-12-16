import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const ManagerInvitePage = lazy(() => import('./manager-invite'))

export const managerInviteRoutes: RouteObject[] = [{ path: Path.ManagerInvite, element: <ManagerInvitePage /> }]
