import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { SECURITY_CHAT_VIEW } from '@/router/chat-views'

const ProjectSecurityPage = lazy(() => import('./project-security'))

export const projectSecurityRoutes: RouteObject[] = [
  { path: Path.ProjectSecurity, element: <ProjectSecurityPage />, handle: { fluid: true, ...SECURITY_CHAT_VIEW } },
]
