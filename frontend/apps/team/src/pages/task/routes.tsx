import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { TASK_CHAT_VIEW } from '@/router/chat-views'

const TaskDetailPage = lazy(() => import('./task'))

export const taskRoutes: RouteObject[] = [
  {
    path: Path.TaskDetail,
    element: <TaskDetailPage />,
    handle: { fluid: true, ...TASK_CHAT_VIEW },
  },
]
