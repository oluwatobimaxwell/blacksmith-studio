import { useNavigate, useParams } from 'react-router-dom'
import { SettingsModal } from '@blacksmith/ui-kit'
import { organizationsWorkspaceProjectsRetrieveOptions, useApiQuery, type OrgWorkspaceProject } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCloseOverlayRoute } from '@/shared/hooks'
import { useOrgContext } from '../components/org-context'
import { ProjectDetailPane } from './components/project-detail-pane'
import { useProjectRail } from './hooks/use-project-rail'

/**
 * One project, opened over the Projects list at
 * `/:workspaceId/projects/roster/:orgProjectId`.
 *
 * The same settings modal a member opens in: the project's panels in
 * the rail, the project in the pane. It was a page of its
 * own, so reading a project cost the list — and the panels were a
 * segmented control inside a surface that already has somewhere to
 * put them.
 *
 * Tied to the route, so a link to a project still opens that
 * project, and closing lands where the reader came from.
 */
export default function TeamProjectDetailPage() {
  const { workspaceId } = useOrgContext()
  const { orgProjectId } = useParams<{ orgProjectId: string }>()
  const p = useBuildPath()
  const navigate = useNavigate()
  const handleClose = useCloseOverlayRoute(p.build(Path.Projects))

  const query = useApiQuery({
    ...organizationsWorkspaceProjectsRetrieveOptions({
      path: { org_id: workspaceId, project_id: orgProjectId ?? '' },
    }),
    enabled: Boolean(workspaceId && orgProjectId),
  })
  const project = query.data as OrgWorkspaceProject | undefined
  const { rail, panel } = useProjectRail(workspaceId, orgProjectId ?? '', project)

  if (!orgProjectId) return null

  return (
    <SettingsModal isOpen onClose={handleClose} rail={rail}>
      <ProjectDetailPane
        orgId={workspaceId}
        projectId={orgProjectId}
        project={project}
        panel={panel}
        isLoading={query.isLoading}
        isError={query.isError}
        // A deleted project has no page to go back to, so this lands
        // on the list rather than wherever the reader came from.
        onRemoved={() => navigate(p.build(Path.Projects))}
      />
    </SettingsModal>
  )
}
