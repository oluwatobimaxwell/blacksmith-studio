import { VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { ServerPerformance } from '../../../environments/tabs/server/components/server-performance'
import { MachineOverview } from '../../../machines/components/machine-overview'
import { MachineUpdate } from '../../../machines/components/machine-update'
import { machineState } from '../../../machines/utils/machine-copy'
import type { EnvironmentServerModel } from '../../hooks/use-environment-server'
import { ServerFactsCard } from './server-facts-card'
import { ServerReadinessCard } from './server-readiness-card'

/** A server at a glance: what the main one does, how busy it has been, whether previews can run on it, and all it
 *  is; how to update a runner too old to update itself. One waiting to connect shows how to link it instead. */
export function ServerOverview({ server }: { server: EnvironmentServerModel }) {
  const { machine, edits, link } = server
  if (!machine) return null
  if (machine.state === 'waiting') {
    return (
      <MachineOverview
        machine={machine}
        onShowCommand={link.showCommandFor}
        onUpdate={edits.update}
        isUpdating={edits.isUpdating}
      />
    )
  }
  return (
    <VStack align="stretch" spacing="lg">
      {server.mainLine && (
        <Text fontSize="13px" color="ink.muted" lineHeight="1.5">
          {server.mainLine}
        </Text>
      )}
      {machine.state === 'offline' && (
        <Text fontSize="13px" color="ink.muted">
          {machineState(machine).label}. It comes back by itself once the server is on and can reach the internet.
        </Text>
      )}
      <ServerPerformance metrics={server.metrics} />
      {machine.is_outdated && !machine.updates_itself && (
        <MachineUpdate machine={machine} onUpdate={edits.update} isUpdating={edits.isUpdating} />
      )}
      <ServerReadinessCard machine={machine} />
      <ServerFactsCard machine={machine} />
    </VStack>
  )
}
