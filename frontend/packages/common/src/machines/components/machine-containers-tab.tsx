import { Boxes } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import type { Machine } from '@blacksmith/api'
import { EmptyState, Text } from '@blacksmith/ui-kit'
import { containerGroups, machineContainers } from '../utils/machine-containers'
import { ContainerGroupCard } from './container-group-card'

/** What runs on the machine, by the preview, Compose project or stack each container belongs to. As its agent last
 *  said: for a machine offline, as it was then. */
export function MachineContainersTab({ machine }: { machine: Machine }) {
  const groups = containerGroups(machineContainers(machine))
  if (groups.length === 0) {
    return (
      <EmptyState
        icon={<Boxes size={22} aria-hidden />}
        title="No containers"
        description="Nothing runs on this machine yet."
      />
    )
  }
  return (
    <VStack align="stretch" spacing="md" pb="md">
      {machine.state !== 'online' && (
        <Text fontSize="12.5px" color="ink.faint">
          As they were when it was last heard from.
        </Text>
      )}
      {groups.map((group) => (
        <ContainerGroupCard key={group.key} group={group} />
      ))}
    </VStack>
  )
}
