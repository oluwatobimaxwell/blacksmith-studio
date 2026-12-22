import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { TASK_CHAT_VIEW } from '@/router/chat-views'

const TaskStudioPage = lazy(() => import('./task-studio'))

export const taskStudioRoutes: RouteObject[] = [
  // The ticket's own address opens it in the reader's chat that worked it, as its studio address does.
  {
    path: Path.TaskDetail,
    element: <TaskStudioPage />,
    handle: { fluid: true, hideRail: true, ...TASK_CHAT_VIEW },
  },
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
