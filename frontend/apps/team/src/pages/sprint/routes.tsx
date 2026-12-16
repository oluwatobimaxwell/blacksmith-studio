import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { SPRINT_CHAT_VIEW } from '@/router/chat-views'

const SprintDetailPage = lazy(() => import('./sprint'))

export const sprintRoutes: RouteObject[] = [
  {
    path: Path.SprintDetail,
    element: <SprintDetailPage />,
    handle: { fluid: true, ...SPRINT_CHAT_VIEW },
  },
]
