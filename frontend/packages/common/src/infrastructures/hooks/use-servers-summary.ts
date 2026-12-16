import { useMemo } from 'react'
import type { DeployTarget } from '@blacksmith/api'
import { serversSummary } from '../utils/servers-summary'
import { serverTiles } from '../utils/server-tiles'
import { useEnvironmentInfrastructure } from './use-environment-infrastructure'
import type { InfrastructuresSectionModel } from './use-infrastructures-section'

/** How an environment's servers stand, and each of them: live for the workspace's admins, as the setup says for others. */
export function useServersSummary(
  section: Pick<InfrastructuresSectionModel, 'setup'>,
  environment: DeployTarget | null,
) {
  const { full, choice } = useEnvironmentInfrastructure(section, environment)
  return useMemo(() => serversSummary(serverTiles(full, choice)), [full, choice])
}
