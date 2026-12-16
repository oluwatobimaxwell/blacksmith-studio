import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { TASK_CHAT_VIEW } from '@/router/chat-views'

const TaskStudioPage = lazy(() => import('./task-studio'))

export const taskStudioRoutes: RouteObject[] = [
  {
    path: Path.TaskStudio,
    element: <TaskStudioPage />,
    handle: { fluid: true, hideRail: true, ...TASK_CHAT_VIEW },
  },
  {
    path: Path.TaskStudioView,
    element: <TaskStudioPage />,
    handle: { fluid: true, hideRail: true, ...TASK_CHAT_VIEW },
  },
]
