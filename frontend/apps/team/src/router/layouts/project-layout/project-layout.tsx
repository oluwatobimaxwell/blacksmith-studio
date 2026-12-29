import { Navigate } from 'react-router-dom'
import { RouteOutlet } from '@blacksmith/common/route-outlet'
import { useCurrentProject } from '@/shared/hooks'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useRouteFlag } from '@/shared/hooks/use-route-flag'
import { projectEntryRedirect } from '../../utils'
import { ProjectProviders } from './components/project-providers'
import { ProjectShellFrame } from './components/project-shell-frame'
import { ProjectStreams } from './components/project-streams'
import { useKeepLastProject } from './hooks/use-keep-last-project'

export function ProjectLayout() {
  const { workspaceId, projectId, project, isLoading, isError } = useCurrentProject()
  const p = useBuildPath()
  const hideRail = useRouteFlag('hideRail')
  const isStudio = useRouteFlag('isStudio')
  useKeepLastProject(workspaceId, project)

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

  return (
    <ProjectProviders projectId={projectId}>
      {hideRail ? (
        // Call routes opt out of the workspace shell so they own the full viewport.
        <>
          <ProjectStreams projectId={projectId} />
          <RouteOutlet />
        </>
      ) : (
        <ProjectShellFrame projectId={projectId} isStudio={isStudio}>
          <RouteOutlet />
        </ProjectShellFrame>
      )}
    </ProjectProviders>
  )
}
