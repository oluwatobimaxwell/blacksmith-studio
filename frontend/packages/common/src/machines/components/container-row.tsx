import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { containerState, type MachineContainer } from '../utils/machine-containers'

interface Props {
  container: MachineContainer
  /** A row of a page's list: lined up with the page, in the page's type, no code font. */
  isOnPage?: boolean
}

/** One container: how it is doing, what it runs, and the ports it publishes on the machine. */
export function ContainerRow({ container, isOnPage = false }: Props) {
  const state = containerState(container)
  const code = isOnPage ? { fontSize: '13px' } : { fontSize: '11.5px', fontFamily: 'mono' }
  return (
    <Flex align="flex-start" gap="sm" px={isOnPage ? 0 : 'md'} py={isOnPage ? 'md' : 'sm'} minW={0}>
      <Box w="7px" h="7px" mt="6px" borderRadius="full" bg={state.dot} flexShrink={0} aria-hidden />
      <Flex direction="column" gap="2px" flex={1} minW={0}>
        <Flex align="baseline" gap="sm" minW={0}>
          <Text fontSize={isOnPage ? '14px' : '13px'} fontWeight={isOnPage ? 500 : 400} color="ink" noOfLines={1}>
            {container.service || container.name}
          </Text>
          {container.service && (
            <Text color="ink.faint" noOfLines={1} {...code}>
              {container.name}
            </Text>
          )}
        </Flex>
        <Text color={isOnPage ? 'ink.muted' : 'ink.faint'} noOfLines={1} {...code}>
          {[container.image, ...container.ports].filter(Boolean).join(' · ')}
        </Text>
      </Flex>
      <Text
        fontSize={isOnPage ? '13px' : '12px'}
        color={state.dot === 'success' ? 'ink.muted' : state.dot}
        flexShrink={0}
      >
        {state.label}
      </Text>
    </Flex>
  )
}
