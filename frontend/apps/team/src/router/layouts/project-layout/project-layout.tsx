import { Navigate } from 'react-router-dom'
import { RouteOutlet } from '@blacksmith/common/route-outlet'
import { useCurrentProject } from '@/shared/hooks'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useRouteFlag } from '@/router/use-route-flag'
import { StudioShell } from '@/features/studio-shell'
import { StudioLayout } from '@/shared/components/studio-frame'
import { AppProjectLinks } from '@/shared/project-links'
import { RunDrawerProvider } from '@/shared/components/run-drawer'
import { TourProvider } from '@blacksmith/common/tour'
import { TOURS, TOUR_STORE } from '@/shared/tour'
import { projectEntryRedirect } from './project-entry-redirect'
import { ProjectStreams } from './project-streams'
import { ProjectBar } from './project-bar'
import { ProjectPage } from './project-page'
import { WorkspaceAccountSwitcher } from '@/router/layouts/account-switcher'
import { ProjectPageRows } from './project-page-rows'
import { ProjectSidebarNotices } from './project-sidebar-notices'
import { useProjectRail } from './project-rail'

export function ProjectLayout() {
  const { workspaceId, projectId, project, isLoading, isError } = useCurrentProject()
  const p = useBuildPath()
  const railEntries = useProjectRail(projectId ?? '')

  const hideRail = useRouteFlag('hideRail')
  const isStudio = useRouteFlag('isStudio')

  if (!projectId || !workspaceId || isError) {
    return <Navigate to={p.build(Path.Projects)} replace />
  }

  // Hold the shell until the project resolves — otherwise the full
  // workspace flashes before a redirect gate below can fire (a
  // newly-assigned member would briefly see a project they still
  // need to onboard into).
  if (isLoading || !project) {
    return null
  }

  const gate = projectEntryRedirect(project)
  if (gate) {
    return <Navigate to={p.build(gate)} replace />
  }

  // Above both shapes of the page, so the studio (which opts out of the
  // shell) knows who else is working too, and going between the two does not
  // tear the drawer's subscriptions down and build them again.
  return (
    <AppProjectLinks>
      <RunDrawerProvider
        projectId={projectId}
        taskHref={(sprintId, taskId) => p.build(Path.TaskDetail, { sprintId, taskId })}
      >
        {hideRail ? (
          // Call routes opt out of the workspace shell so they own the full viewport.
          <>
            <ProjectStreams projectId={projectId} />
            <RouteOutlet />
          </>
        ) : (
          <TourProvider tours={TOURS} store={TOUR_STORE}>
            {/* The project in the studio's frame: the person's chats and the project's pages down the left, kept as the page
                beside them changes; a studio page draws its own bar, any other the project's bar over it. */}
            <StudioShell
              projectId={projectId}
              notices={<ProjectSidebarNotices projectId={projectId} />}
              pages={<ProjectPageRows projectId={projectId} entries={railEntries} />}
              foot={<WorkspaceAccountSwitcher isCollapsed={false} />}
            >
              {isStudio ? (
                <>
                  <ProjectStreams projectId={projectId} />
                  <RouteOutlet />
                </>
              ) : (
                <StudioLayout
                  header={<ProjectBar />}
                  railEntries={railEntries}
                  main={
                    <ProjectPage>
                      <ProjectStreams projectId={projectId} />
                      <RouteOutlet />
                    </ProjectPage>
                  }
                />
              )}
            </StudioShell>
          </TourProvider>
        )}
      </RunDrawerProvider>
    </AppProjectLinks>
  )
}
