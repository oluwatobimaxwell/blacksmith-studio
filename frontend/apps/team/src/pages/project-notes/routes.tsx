import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const ProjectNotesPage = lazy(() => import('./project-notes'))

export const projectNotesRoutes: RouteObject[] = [
  {
    path: Path.ProjectNotes,
    element: <ProjectNotesPage />,
    handle: { fluid: true },
  },
]
