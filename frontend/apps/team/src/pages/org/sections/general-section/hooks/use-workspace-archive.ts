import { useNavigate } from 'react-router-dom'
import { useOrgCapabilities } from '@/api/hooks/organizations'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'

/** Whether this person may archive the workspace, the owner alone, and where they land once it is: their projects. */
export function useWorkspaceArchive(workspaceId: string) {
  const { canManageOrgDanger } = useOrgCapabilities(workspaceId)
  const navigate = useNavigate()
  const p = useBuildPath()
  return { canArchive: canManageOrgDanger, onArchived: () => navigate(p.build(Path.Projects)) }
}
