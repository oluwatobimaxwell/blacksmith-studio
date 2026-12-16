import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const ProjectJoinPage = lazy(() => import('./project-join'))

export const projectJoinRoutes: RouteObject[] = [{ path: Path.ProjectJoin, element: <ProjectJoinPage /> }]
