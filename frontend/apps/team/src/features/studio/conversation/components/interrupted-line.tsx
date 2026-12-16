import { Square } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** Where the turn was stopped before it finished, and that the next message picks up from here. */
export function InterruptedLine() {
  return (
    <Flex align="center" gap="sm">
      <Flex
        boxSize="22px"
        flexShrink={0}
        align="center"
        justify="center"
        borderRadius="md"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="surface.raised"
        color="ink.muted"
      >
        <Square size={9} fill="currentColor" aria-hidden />
      </Flex>
      <Text fontSize="13px" fontWeight={500}>
        Stopped here
      </Text>
      <Text fontSize="12.5px" color="ink.faint">
        Your next message picks up from this point.
      </Text>
    </Flex>
  )
}
