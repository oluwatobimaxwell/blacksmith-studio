import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { ProjectIndexRedirect } from './components/project-index-redirect'

const ProjectPage = lazy(() => import('./project'))

export const projectRoutes: RouteObject[] = [
  { path: Path.Project, element: <ProjectIndexRedirect /> },
  { path: Path.ProjectOverview, element: <ProjectPage />, handle: { fluid: true } },
]
