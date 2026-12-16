import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const ProjectPage = lazy(() => import('./project'))

export const projectRoutes: RouteObject[] = [{ path: Path.Project, element: <ProjectPage />, handle: { fluid: true } }]
