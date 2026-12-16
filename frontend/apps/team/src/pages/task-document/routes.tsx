import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { TASK_WRITING_CHAT_VIEW } from '@/router/chat-views'
import { Path } from '@/router/paths'

const TaskDocumentPage = lazy(() => import('./task-document'))

export const taskDocumentRoutes: RouteObject[] = [
  {
    path: Path.TaskNew,
    element: <TaskDocumentPage />,
    handle: { fluid: true, hideRail: true, ...TASK_WRITING_CHAT_VIEW },
  },
  {
    path: Path.TaskEdit,
    element: <TaskDocumentPage />,
    handle: { fluid: true, hideRail: true, ...TASK_WRITING_CHAT_VIEW },
  },
]
