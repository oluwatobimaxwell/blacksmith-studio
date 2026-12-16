import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { BACKLOG_CHAT_VIEW } from '@/router/chat-views'

const BacklogPage = lazy(() => import('./backlog'))

export const backlogRoutes: RouteObject[] = [
  { path: Path.Backlog, element: <BacklogPage />, handle: BACKLOG_CHAT_VIEW },
]
