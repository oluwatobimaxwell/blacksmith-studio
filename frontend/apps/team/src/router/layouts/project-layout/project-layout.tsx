import { Navigate, useMatches } from 'react-router-dom'
import { RouteOutlet } from '@blacksmith/common/route-outlet'
import { useCurrentProject } from '@/shared/hooks'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { StudioLayout } from '@/shared/components/studio-frame'
import { AppProjectLinks } from '@/shared/project-links'
import { RunDrawerProvider } from '@/shared/components/run-drawer'
import { TourProvider } from '@blacksmith/common/tour'
import { TOURS, TOUR_STORE } from '@/shared/tour'
import { projectEntryRedirect } from './project-entry-redirect'
import { ProjectStreams } from './project-streams'
import { ProjectBar } from './project-bar'
import { ProjectPage } from './project-page'
import { ProjectRail, useProjectRail } from './project-rail'

export function ProjectLayout() {
  const matches = useMatches()
  const { workspaceId, projectId, project, isLoading, isError } = useCurrentProject()
  const p = useBuildPath()
  const railEntries = useProjectRail(projectId ?? '')

  const hideRail = matches.some((m) => (m.handle as { hideRail?: boolean } | undefined)?.hideRail)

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
            {/* The project as a studio: its bar across the top, the project and its pages on a rail down the left, and the page the
                rail has open, the whole width beside it. */}
            <StudioLayout
              header={<ProjectBar project={project} />}
              rail={<ProjectRail project={project} entries={railEntries} />}
              railEntries={railEntries}
              main={
                <ProjectPage>
                  <ProjectStreams projectId={projectId} />
                  <RouteOutlet />
                </ProjectPage>
              }
            />
          </TourProvider>
        )}
      </RunDrawerProvider>
    </AppProjectLinks>
  )
}
