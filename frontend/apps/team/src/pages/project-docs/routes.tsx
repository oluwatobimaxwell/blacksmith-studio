import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { DOCS_CHAT_VIEW } from '@/router/chat-views'

const ProjectDocPage = lazy(() => import('./project-doc'))
const ProjectDocsPage = lazy(() => import('./project-docs'))

/** The docs and a doc; the frame draws the Docs page's own list of them beside both. A doc is written where it is
 *  read. */
export const projectDocsRoutes: RouteObject[] = [
  { path: Path.ProjectDocs, element: <ProjectDocsPage />, handle: { fluid: true, ...DOCS_CHAT_VIEW } },
  { path: Path.ProjectDocDetail, element: <ProjectDocPage />, handle: { fluid: true, ...DOCS_CHAT_VIEW } },
]
