import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { containerState, type MachineContainer } from '../utils/machine-containers'

/** Past this many, the rest are counted rather than drawn. */
const MOST = 8

/** A dot for each container in a group, coloured by how it is doing: the group's health at a glance, closed. */
export function ContainerDots({ containers }: { containers: readonly MachineContainer[] }) {
  const extra = containers.length - MOST
  return (
    <Flex align="center" gap="3px" aria-hidden>
      {containers.slice(0, MOST).map((container) => (
        <Box key={container.id} w="6px" h="6px" borderRadius="full" bg={containerState(container).dot} />
      ))}
      {extra > 0 && (
        <Text fontSize="11px" color="ink.faint" ml="2px">
          +{extra}
        </Text>
      )}
    </Flex>
  )
}
