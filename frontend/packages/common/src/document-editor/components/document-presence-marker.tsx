import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { DocumentPresence } from '../types'

/** Who is writing here: their face and a line, in the accent, beside what they are writing. */
export function DocumentPresenceMarker({ presence }: { presence: DocumentPresence }) {
  return (
    <Flex
      role="status"
      aria-live="polite"
      align="center"
      gap="xs"
      px="sm"
      py="xs"
      borderRadius="full"
      bg="accent.soft"
      color="accent.text"
      flexShrink={0}
    >
      {presence.avatar ?? <Box w="6px" h="6px" borderRadius="full" bg="accent" />}
      <Text fontSize="12px" fontWeight={500} color="inherit" whiteSpace="nowrap">
        {presence.label}
      </Text>
    </Flex>
  )
}
