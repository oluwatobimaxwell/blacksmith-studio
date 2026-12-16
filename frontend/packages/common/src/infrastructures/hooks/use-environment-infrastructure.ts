import type { DeployTarget } from '@blacksmith/api'
import { useInfrastructures } from '../../queries/machines'
import type { InfrastructuresSectionModel } from './use-infrastructures-section'

/** The servers an environment deploys to: in full and live for the workspace's owners and admins, who manage them; as
 *  the project's setup names them for everyone else. */
export function useEnvironmentInfrastructure(
  section: Pick<InfrastructuresSectionModel, 'setup'>,
  environment: DeployTarget | null,
) {
  const { setup } = section
  const canManageServers = !!setup?.can_link_machines
  const workspaceId = canManageServers ? (setup?.workspace_id ?? '') : ''
  const { infrastructures, isLoading } = useInfrastructures(workspaceId)
  const deploysTo = environment?.infrastructure ?? ''
  return {
    canManageServers,
    workspaceId,
    /** Every infrastructure of the workspace, for its admins. */
    infrastructures,
    isLoading: canManageServers && isLoading,
    deploysTo,
    full: infrastructures.find((each) => each.id === deploysTo) ?? null,
    choice: setup?.infrastructures.find((each) => each.id === deploysTo) ?? null,
  }
}
