import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { SPRINT_WRITING_CHAT_VIEW } from '@/router/chat-views'
import { Path } from '@/router/paths'

const SprintStudioPage = lazy(() => import('./sprint-studio'))

export const sprintStudioRoutes: RouteObject[] = [
  {
    path: Path.SprintStudio,
    element: <SprintStudioPage />,
    handle: { fluid: true, hideRail: true, ...SPRINT_WRITING_CHAT_VIEW },
  },
]
