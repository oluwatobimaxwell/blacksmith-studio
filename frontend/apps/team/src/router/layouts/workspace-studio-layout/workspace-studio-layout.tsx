import { RouteOutlet } from '@blacksmith/common/route-outlet'
import { ProjectScopeContext } from '@blacksmith/common/hooks'
import { useShellProject } from './hooks/use-shell-project'
import { ProjectProviders, ProjectShellFrame } from '../project-layout'
import { WorkspaceOrgLayout } from '../workspace-org-layout'

/** The workspace's Projects and Apps beside the sidebar of the project last opened in it, kept as it was; with none
 *  opened yet, or one that cannot open, the workspace's own frame. */
export function WorkspaceStudioLayout() {
  const shell = useShellProject()
  if (shell.isLoading) return null
  if (!shell.projectId) return <WorkspaceOrgLayout />
  return (
    <ProjectScopeContext.Provider value={shell.projectId}>
      <ProjectProviders projectId={shell.projectId}>
        <ProjectShellFrame projectId={shell.projectId} isStudio={false}>
          <RouteOutlet />
        </ProjectShellFrame>
      </ProjectProviders>
    </ProjectScopeContext.Provider>
  )
}
