import { lazy } from 'react'
import type { NonIndexRouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

const ProjectsPage = lazy(() => import('./projects'))

/** The Projects page; what opens over it is the router's to add. */
export const projectsListingRoute: NonIndexRouteObject = { path: Path.Projects, element: <ProjectsPage /> }
