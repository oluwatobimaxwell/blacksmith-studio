import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { CODEBASE_CHAT_VIEW } from '@/router/chat-views'

const ProjectCodebasePage = lazy(() => import('./project-codebase'))

export const projectCodebaseRoutes: RouteObject[] = [
  {
    path: Path.ProjectCodebase,
    element: <ProjectCodebasePage />,
    // Reading code is what this page is for, and the workspace rail
    // takes room from it without giving anything back. `hideRail` is
    // the flag `ProjectLayout` actually reads; `fluid` is declared by
    // twenty routes and read by nothing.
    handle: { hideRail: true, ...CODEBASE_CHAT_VIEW },
  },
]
