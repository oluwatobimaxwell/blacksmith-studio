import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { FirstSectionRedirect } from '@/shared/components/first-section-redirect'
import { Path } from '@/router/paths'

const ProjectSettingsPage = lazy(() => import('./project-settings'))
const CodebaseAccessSection = lazy(() => import('./sections/codebase-access-section'))
const ConnectorsSection = lazy(() => import('./sections/connectors-section'))
const DangerSection = lazy(() => import('./sections/danger-section'))
const GeneralSection = lazy(() => import('./sections/general-section'))
const FlowSection = lazy(() => import('./sections/flow-section'))
const GithubSection = lazy(() => import('./sections/github-section'))
const MembersSection = lazy(() => import('./sections/members-section'))
const SecuritySection = lazy(() => import('./sections/security-section'))
const WorkSection = lazy(() => import('./sections/work-section'))
const WorkspaceSection = lazy(() => import('./sections/workspace-section'))

export const projectSettingsRoutes: RouteObject[] = [
  {
    path: Path.ProjectSettings,
    element: <ProjectSettingsPage />,
    children: [
      { index: true, element: <FirstSectionRedirect to="general" /> },
      { path: 'general', element: <GeneralSection /> },
      { path: 'work', element: <WorkSection /> },
      { path: 'flow', element: <FlowSection /> },
      { path: 'workspace', element: <WorkspaceSection /> },
      { path: 'github', element: <GithubSection /> },
      { path: 'codebase-access', element: <CodebaseAccessSection /> },
      { path: 'members', element: <MembersSection /> },
      { path: 'connectors', element: <ConnectorsSection /> },
      { path: 'security', element: <SecuritySection /> },
      { path: 'danger', element: <DangerSection /> },
    ],
  },
]
