/**
 * Application Routes
 *
 * The auth package's `createAuthRoutes` is the single entry point — it owns
 * the root `<Auth>` wrapper that implicitly guards every non-anonymous path,
 * mounts the auth pages, and nests the app routes underneath.
 *
 * Authenticated routes are split across three layouts:
 *   - WorkspaceOrgLayout — the workspace: its overview, projects, people,
 *                          settings and billing, and the ceremonies before
 *                          a project is ready
 *   - WorkspaceLayout    — pages outside any one workspace
 *   - ProjectLayout      — inside a project
 */

import type { RouteObject } from 'react-router-dom'
import { AuthLayout, createAuthRoutes } from '@blacksmith/auth'
import { Path } from '@/router/paths'
import { ProjectLayout } from '@/router/layouts/project-layout'
import { WorkspaceLayout } from '@/router/layouts/workspace-layout'
import { WorkspaceOrgLayout } from '@/router/layouts/workspace-org-layout'
import { WorkspaceStudioLayout } from '@/router/layouts/workspace-studio-layout'
import { RouteErrorBoundary } from '@/router/error-boundary'
import { trackSignedUp } from '@/shared/measurement'
import { LegacyProjectRedirect } from '@/router/legacy-project-redirect'
import { WorkspaceAccessGate } from '@/router/workspace-access-gate'
import { WorkspaceRootRedirect } from '@/router/workspace-root-redirect'
import NotFoundPage from '@/shared/components/not-found-page'
import { ProjectHomeRedirect } from '@blacksmith/common/project-home-redirect'
import { SearchLayer } from '@/shared/search'
import { helpRoutes } from '@/pages/help'
import { organizationRoutes } from '@/pages/organization'
import { appsRoutes } from '@/pages/apps'
import { projectsListingRoute } from '@/pages/projects'
import { settingsRoutes } from '@/pages/settings'
import { setupRoutes } from '@/pages/setup'
import { projectJoinRoutes } from '@/pages/project-join'
import { connectorCallbackRoutes } from '@/pages/connector-callback'
import { developerSignInRoutes } from '@/pages/developer-sign-in'
import { githubCallbackRoutes } from '@/pages/github-callback'
import { projectRoutes } from '@/pages/project'
import { projectSettingsRoutes } from '@/pages/project-settings'
import { sprintsRoutes } from '@/pages/sprints'
import { backlogRoutes } from '@/pages/backlog'
import { flowBoardRoutes } from '@/pages/flow-board'
import { sprintRoutes } from '@/pages/sprint'
import { taskStudioRoutes } from '@/pages/task-studio'
import { sprintStudioRoutes } from '@/pages/sprint-studio'
import { taskDocumentRoutes } from '@/pages/task-document'
import { projectCodebaseRoutes } from '@/pages/project-codebase'
import { projectInfrastructuresRoutes } from '@/pages/project-infrastructures'
import { projectStudioRoutes } from '@/pages/project-studio'
import { projectDocsRoutes } from '@/pages/project-docs'
import { projectSecurityRoutes } from '@/pages/project-security'
import { projectNotesRoutes } from '@/pages/project-notes'
import { notificationsRedirects, projectNotificationsRedirects } from '@/router/notifications-redirects'
import { enrollmentInviteRoutes } from '@/pages/enrollment-invite'
import { managerInviteRoutes } from '@/pages/manager-invite'
import { OrgScope, orgLegacyRoutes, orgRoutes, projectRosterRoutes } from '@/pages/org'
import { WorkspaceSetupRoute } from './workspace-setup-route'
// blacksmith:import

const appRoutes: RouteObject[] = [
  // Bare `/` (and the legacy `/setup` from stale bookmarks / emails)
  // resolves the apprentice's default workspace via `useMe` and
  // rewrites the URL to the workspace-scoped equivalent.
  { path: '/', element: <WorkspaceRootRedirect /> },
  { path: '/setup', element: <WorkspaceRootRedirect /> },
  { path: Path.WorkspaceSetup, element: <WorkspaceSetupRoute /> },
  // Workspace-scoped surfaces that share the outer chrome (workspace
  // rail + Blacksmith mark + account menu) without the inner project
  // sidebar. Dashboard, create-project wizard, and every
  // ceremony-style project surface (setup, join)
  // live here so the apprentice keeps rail continuity while walking
  // through them — the ceremonies just don't need the project's
  // primary nav yet.
  //
  // `WorkspaceAccessGate` wraps the layout so URLs referencing a
  // workspace the caller can't reach (stale bookmarks, revoked
  // access, shared links to somebody else's org) route to the
  // caller's default workspace instead of rendering a blank surface.
  {
    element: <WorkspaceAccessGate />,
    children: [
      {
        // Projects, beside the sidebar of the project last opened.
        element: <SearchLayer />,
        children: [
          {
            element: <WorkspaceStudioLayout />,
            children: [
              {
                element: <OrgScope />,
                children: [
                  // A project the reader is not on opens its roster over the list.
                  { ...projectsListingRoute, children: projectRosterRoutes },
                ],
              },
            ],
          },
        ],
      },
      {
        element: <WorkspaceOrgLayout />,
        children: [
          // The workspace's own pages, given the workspace once.
          {
            element: <OrgScope />,
            children: orgRoutes,
          },
          ...setupRoutes,
          ...projectJoinRoutes,
          // blacksmith:workspace-org-routes
        ],
      },
    ],
  },
  // Addresses from when running the workspace was an area of its own.
  {
    element: <WorkspaceAccessGate />,
    children: [...orgLegacyRoutes],
  },
  {
    element: <WorkspaceLayout />,
    children: [
      ...organizationRoutes,
      ...helpRoutes,
      ...notificationsRedirects,
      // blacksmith:workspace-routes
    ],
  },
  // /settings owns its own full-screen shell (sidebar + content), so
  // it sits outside the workspace header for the same reason.
  ...settingsRoutes,
  // GitHub OAuth callback — rendered headless inside a popup.
  ...githubCallbackRoutes,
  ...connectorCallbackRoutes,
  // /developer/sign-in?code= — approving the apps CLI's sign-in.
  ...developerSignInRoutes,
  // /enrollments/invite/:token — anonymous-allowed landing for the
  // academy enrollment email. No backend preview; the page is
  // generic on purpose.
  ...enrollmentInviteRoutes,
  // /managers/invite/:token — anonymous-allowed landing for an org
  // manager invite email. No backend preview (org + role stay private
  // until claim); accept requires auth, so the page bounces anon
  // visitors through sign-in and back.
  ...managerInviteRoutes,
  // Project-scoped surfaces — always `:workspaceId + :projectId` in
  // the URL. Gated by `WorkspaceAccessGate` for the same reason as
  // the workspace-org layout above.
  {
    element: <WorkspaceAccessGate />,
    children: [
      {
        // Search is fenced to the project you have open, so it mounts
        // where that is true and nowhere else. Above the layout rather
        // than inside it, so the palette is a sibling of the page
        // instead of something the sidebar owns.
        element: <SearchLayer />,
        children: [
          {
            element: <ProjectLayout />,
            children: [
              ...projectRoutes,
              ...projectSettingsRoutes,
              ...projectNotificationsRedirects,
              ...sprintsRoutes,
              ...backlogRoutes,
              ...flowBoardRoutes,
              ...sprintRoutes,
              ...taskStudioRoutes,
              ...sprintStudioRoutes,
              ...taskDocumentRoutes,
              ...projectCodebaseRoutes,
              ...projectInfrastructuresRoutes,
              ...projectStudioRoutes,
              ...projectDocsRoutes,
              ...projectSecurityRoutes,
              ...projectNotesRoutes,
              // The workspace's apps, under the project's sidebar and the workspace's scope.
              { element: <OrgScope />, children: appsRoutes },
              // Last: a page of the project this app does not have opens the project.
              { path: Path.ProjectPageFallback, element: <ProjectHomeRedirect /> },
              // blacksmith:routes
            ],
          },
        ],
      },
    ],
  },
  // Legacy `/[projectId]/...` compat. Every project-scoped route now
  // lives under `/[workspaceId]/projects/[projectId]/...` — this
  // catch-all resolves the project's workspace and rewrites the URL
  // in place, so already-sent email links and stale bookmarks still
  // land on the right page. React Router's ranking prefers static
  // top-level segments (/settings, /setup, /organization, …) over
  // this `:legacyProjectId` param, so it only fires for unclaimed
  // top-level 2+-segment shapes.
  { path: '/:legacyProjectId/*', element: <LegacyProjectRedirect /> },
  { path: '*', element: <NotFoundPage /> },
]

export const routes: RouteObject[] = createAuthRoutes(
  {
    app: 'user',
    allowSignUp: true,
    extraAnonymousRoutes: [Path.EnrollmentInvite, Path.ManagerInvite],
    authLayout: <AuthLayout />,
    // At the root, so every route is covered by it. A lazily-loaded
    // route that a deploy has moved out from under an open tab throws
    // wherever it happens to be mounted, and the three layouts that
    // used to carry their own boundary between them did not cover the
    // routes at the top level.
    errorElement: <RouteErrorBoundary />,
    onSignedUp: (_user, method) => trackSignedUp(method),
  },
  appRoutes,
)
