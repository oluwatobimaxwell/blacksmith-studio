import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { INFRASTRUCTURE_ROUTES } from '@blacksmith/common/infrastructures'
import { Path } from '@/router/paths'

const ProjectInfrastructuresPage = lazy(() => import('./project-infrastructures'))

export const projectInfrastructuresRoutes: RouteObject[] = [
  {
    path: Path.ProjectInfrastructures,
    element: <ProjectInfrastructuresPage />,
    children: INFRASTRUCTURE_ROUTES,
  },
]
