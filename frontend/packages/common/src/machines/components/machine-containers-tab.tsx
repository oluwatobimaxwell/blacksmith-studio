import { Boxes } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import type { Machine } from '@blacksmith/api'
import { EmptyState, Text } from '@blacksmith/ui-kit'
import { containerGroups, machineContainers } from '../utils/machine-containers'
import { ContainerGroupCard } from './container-group-card'
import { ContainerGroupFold } from './container-group-fold'

interface Props {
  machine: Machine
  /** On a page rather than in a drawer: each group under a folding heading, not in a card. */
  isOnPage?: boolean
}

/** What runs on the machine, by the preview, Compose project or stack each container belongs to. As its agent last
 *  said: for a machine offline, as it was then. */
export function MachineContainersTab({ machine, isOnPage = false }: Props) {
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
    <VStack align="stretch" spacing={isOnPage ? 'xl' : 'md'} pb="md">
      {machine.state !== 'online' && (
        <Text fontSize={isOnPage ? '13px' : '12.5px'} color="ink.faint">
          As they were when it was last heard from.
        </Text>
      )}
      {groups.map((group) =>
        isOnPage ? (
          <ContainerGroupFold key={group.key} group={group} />
        ) : (
          <ContainerGroupCard key={group.key} group={group} />
        ),
      )}
    </VStack>
  )
}
