import '@xterm/xterm/css/xterm.css'
import { RotateCcw } from 'lucide-react'
import { Box, HStack } from '@chakra-ui/react'
import { Button, Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import { useContainerTerminal } from '../hooks/use-container-terminal'
import { TERMINAL_STATE_LOOK } from '../utils/terminal-state-look'

interface Props {
  projectId: string
  deploymentId: string
  /** The container's name on its server. */
  container: string
}

/** A shell inside the container, typed into here and run there: how it stands across the top, the terminal under it,
 *  and a fresh one when it ends. */
export function ContainerTerminal({ projectId, deploymentId, container }: Props) {
  const terminal = useContainerTerminal(projectId, deploymentId, container)
  const look = TERMINAL_STATE_LOOK[terminal.state]
  return (
    <Flex direction="column" flex={1} minH={0}>
      <HStack justify="space-between" px="lg" py="sm" borderBottom="1px solid" borderColor="border.subtle" spacing="md">
        <HStack spacing="sm" minW={0}>
          {look.dot && <LiveDot intent={look.dot} size="sm" />}
          <Text fontSize="12.5px" color={terminal.state === 'refused' ? 'danger' : 'ink.muted'} noOfLines={1}>
            {terminal.note || look.label}
          </Text>
        </HStack>
        {(terminal.state === 'ended' || terminal.state === 'refused') && (
          <Button
            variant="subtle"
            size="xs"
            leftIcon={<RotateCcw size={12} aria-hidden />}
            onClick={terminal.reopen}
            flexShrink={0}
          >
            Open again
          </Button>
        )}
      </HStack>
      <Box
        ref={terminal.ref}
        flex={1}
        minH="320px"
        h="calc(100vh - 260px)"
        px="sm"
        py="xs"
        bg="surface.canvas"
        overflow="hidden"
      />
    </Flex>
  )
}
