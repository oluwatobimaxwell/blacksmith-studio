import { useNavigate } from 'react-router-dom'
import { WorkspaceSetupRoute as SetupRoute } from '@blacksmith/common/workspace-setup'
import { createdWorkspacePath } from '@/shared/utils'

/** Setup, opening the new workspace where this app opens it. */
export function WorkspaceSetupRoute() {
  const navigate = useNavigate()
  return <SetupRoute onCreated={(created) => navigate(createdWorkspacePath(created), { replace: true })} />
}
