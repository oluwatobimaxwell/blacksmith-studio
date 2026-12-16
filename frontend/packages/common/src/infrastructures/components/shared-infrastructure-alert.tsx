import { Alert } from '@blacksmith/ui-kit'
import type { EnvironmentServersModel } from '../hooks/use-environment-servers'

/** Before its servers are changed while others deploy there too: those changes reach them as well. */
export function SharedInfrastructureAlert({ servers }: { servers: EnvironmentServersModel }) {
  if (!servers.canManageServers || servers.also.length === 0) return null
  return (
    <Alert intent="warning" title="Others deploy here too">
      {`Adding servers or changing the main one here also changes where ${servers.also.join(', ')} run.`}
    </Alert>
  )
}
