import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { containerState, type MachineContainer } from '../utils/machine-containers'

/** One container: how it is doing, what it runs, and the ports it publishes on the machine. */
export function ContainerRow({ container }: { container: MachineContainer }) {
  const state = containerState(container)
  return (
    <Flex align="flex-start" gap="sm" px="md" py="sm" minW={0}>
      <Box w="7px" h="7px" mt="6px" borderRadius="full" bg={state.dot} flexShrink={0} aria-hidden />
      <Flex direction="column" gap="2px" flex={1} minW={0}>
        <Flex align="baseline" gap="sm" minW={0}>
          <Text fontSize="13px" color="ink" noOfLines={1}>
            {container.service || container.name}
          </Text>
          {container.service && (
            <Text fontSize="11.5px" color="ink.faint" fontFamily="mono" noOfLines={1}>
              {container.name}
            </Text>
          )}
        </Flex>
        <Text fontSize="11.5px" color="ink.faint" fontFamily="mono" noOfLines={1}>
          {[container.image, ...container.ports].filter(Boolean).join(' · ')}
        </Text>
      </Flex>
      <Text fontSize="12px" color={state.dot === 'success' ? 'ink.muted' : state.dot} flexShrink={0}>
        {state.label}
      </Text>
    </Flex>
  )
}
